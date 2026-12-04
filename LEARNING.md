# Learning guide: how JobTrack works

This guide walks through the whole project as if you are learning web
development from scratch. Read it top to bottom once, then keep it open while
you read the code. Every file mentioned here also has comments explaining *why*
it is written the way it is.

**Contents**

1. [The big picture](#1-the-big-picture)
2. [Key ideas you need first](#2-key-ideas-you-need-first)
3. [How Express works](#3-how-express-works)
4. [What every folder and file does](#4-what-every-folder-and-file-does)
5. [Following one request from the browser to the database and back](#5-following-one-request-from-the-browser-to-the-database-and-back)
6. [The database layer](#6-the-database-layer)
7. [Validation and error handling](#7-validation-and-error-handling)
8. [The front end](#8-the-front-end)
9. [How the tests work](#9-how-the-tests-work)
10. [Linting and CI](#10-linting-and-ci)
11. [Deployment on Render](#11-deployment-on-render)
12. [Exercises to practise](#12-exercises-to-practise)
13. [10 interview questions with answers](#13-10-interview-questions-with-answers)

---

## 1. The big picture

JobTrack has three parts that talk to each other:

```
┌──────────────────────┐   HTTP request (JSON)    ┌──────────────────────┐   SQL    ┌─────────────┐
│  Browser (front end) │ ───────────────────────▶ │  Node.js + Express   │ ───────▶ │   SQLite    │
│  HTML / CSS / JS     │ ◀─────────────────────── │  (back end / API)    │ ◀─────── │  database   │
└──────────────────────┘   HTTP response (JSON)   └──────────────────────┘   rows   └─────────────┘
```

- The **front end** (`public/`) is what you see. It is just files the browser
  downloads: `index.html` (structure), `styles.css` (looks) and JavaScript
  (behaviour).
- The **back end** (`src/`) is a program running on your computer (the
  "server"). It receives requests like "give me all applications" or "save
  this new application", checks them, talks to the database, and replies.
- The **database** (`data/jobtrack.db`) stores the data permanently, so it is
  still there after you restart the server.

The front end never touches the database directly. It always asks the back end
through the **API** (Application Programming Interface): a set of URLs such as
`GET /api/applications` that the back end promises to answer in a known format.

---

## 2. Key ideas you need first

**HTTP** is the language browsers and servers use. Every request has:

- a **method** (verb) saying what you want to do:
  `GET` (read), `POST` (create), `PUT` (replace), `PATCH` (partly update), `DELETE` (remove);
- a **URL/path**, e.g. `/api/applications/5`;
- optional **headers** (metadata such as `Content-Type: application/json`);
- an optional **body** (the data, for POST/PUT/PATCH).

Every response has a **status code**, a number that summarises what happened:

| Code | Meaning | Used in JobTrack when… |
| ---- | ------- | ---------------------- |
| 200 OK | Success | You read or updated something |
| 201 Created | Success, something new was created | `POST /api/applications` |
| 204 No Content | Success, nothing to send back | `DELETE` |
| 400 Bad Request | Your request is wrong | Missing company, bad date, invalid JSON… |
| 404 Not Found | That thing does not exist | Id 999 does not exist |
| 413 Payload Too Large | Body is too big | More than 100 KB of JSON |
| 500 Internal Server Error | The server has a bug | Anything unexpected |

Rule of thumb: **4xx = the client's fault, 5xx = the server's fault.**

**REST** is a convention for designing APIs around *resources* (here:
"applications"). The URL names the thing, the method says what to do with it:

```
GET    /api/applications      → list them
POST   /api/applications      → create one
GET    /api/applications/7    → read #7
PUT    /api/applications/7    → replace #7
PATCH  /api/applications/7    → change some fields of #7
DELETE /api/applications/7    → delete #7
```

**JSON** (JavaScript Object Notation) is the text format used for the data:
`{"company": "Acme", "role": "Developer"}`.

**Node.js** lets you run JavaScript outside the browser, so the same language
is used on both the front and back end. **npm** is Node's package manager: it
downloads libraries (listed in `package.json`) into `node_modules/`.

---

## 3. How Express works

Node can create a web server on its own, but it is very low-level. **Express**
is a small library that makes it easy. Two ideas cover 90% of Express:

### Idea 1: Routes

A route says "when a request with **this method** and **this path** arrives,
run **this function**":

```js
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});
```

- `req` (request) holds everything the client sent: `req.params` (parts of the
  path like `:id`), `req.query` (the `?search=acme` part), `req.body` (the JSON body).
- `res` (response) is how you reply: `res.status(201)`, `res.json(data)`,
  `res.send(text)`, `res.end()`.

### Idea 2: Middleware

**Middleware** is a function that runs *before* (or instead of) the final
route handler. It receives `(req, res, next)` and either:

- sends a response itself (and the chain stops), or
- calls `next()` to pass control to the next function, or
- calls `next(error)` to jump straight to the error handler.

Think of an assembly line. A request travels through the middleware in the
order they were registered with `app.use(...)`:

```
request
  → express.json()       turns the JSON text body into a JS object (req.body)
  → express.static()     if the URL is a file in public/, send it and stop
  → router               find the matching route…
       → validateId      is :id a positive number? if not → next(error)
       → validateBody    is the body valid?        if not → next(error)
       → controller      do the work and send the response
  → notFound             no route matched → 404 error
  → errorHandler         any error from above → JSON error response
```

An **error-handling middleware** is recognised by having **four** parameters
`(err, req, res, next)`. Ours lives in `src/middleware/errorHandler.js`.

In Express 5 (which we use), if a route handler throws an error — or returns a
Promise that rejects — Express automatically forwards it to the error handler.
That is why our controllers can simply `throw new HttpError(404, '...')`.

### Routers

A `Router` is a mini-app for a group of routes. In `app.js`:

```js
app.use('/api/applications', applicationsRouter);
```

means every route inside `routes/applications.js` is relative to
`/api/applications`, so `router.get('/:id', …)` handles `/api/applications/7`.

---

## 4. What every folder and file does

The back end is split into **layers**. Each layer has one job, which makes the
code easier to read, change and test. This is called **separation of concerns**.

```
routes  →  middleware  →  controllers  →  repository (db)  →  SQLite
"which URL?"  "is input OK?"  "what to do?"    "what SQL?"
```

### `src/`

| File | Job |
| ---- | --- |
| `server.js` | **Entry point** (`npm start` runs this). Opens the database, starts listening on a port, closes the DB cleanly on Ctrl+C. |
| `app.js` | **Builds** the Express app: registers middleware and routes in the right order. It does *not* listen on a port, so tests can import it. |
| `config.js` | Reads settings (`PORT`, `DB_PATH`) from environment variables with defaults. Tests automatically get an in-memory database. |
| `constants.js` | The list of statuses, shared by validation, stats and the database, so they can never disagree. |

### `src/routes/`

Maps URLs + methods to middleware and controller functions. No logic here,
just "wiring". Note that `/export` is declared **before** `/:id`, otherwise
Express would treat the word "export" as an id.

### `src/controllers/`

The logic for each endpoint: read the request, call the repository, send the
response. Controllers never write SQL and never format error responses
themselves; they throw an `HttpError` and let the error handler do it.

- `applicationsController.js`: list, get one, create, update (PUT and PATCH), delete, CSV export.
- `statsController.js`: computes the dashboard numbers.

### `src/middleware/`

| File | Job |
| ---- | --- |
| `validateId.js` | Rejects ids like `abc`, `0`, `-1`, `1.5` with a 400 before the controller runs. |
| `validateBody.js` | Runs the validation rules on `req.body`; on success replaces it with the cleaned data. |
| `notFound.js` | Turns "no route matched" into a 404 error. |
| `errorHandler.js` | The **one place** that turns errors into JSON responses with the right status code. |

### `src/db/`

| File | Job |
| ---- | --- |
| `schema.sql` | The table definition (`CREATE TABLE IF NOT EXISTS …`), with `CHECK` constraints as a last line of defence. |
| `database.js` | Opens **one** shared connection and runs the schema on first use. |
| `applicationRepository.js` | **All the SQL** for applications. Converts between database `snake_case` columns and API `camelCase` fields. |

### `src/utils/`

| File | Job |
| ---- | --- |
| `validation.js` | The rules for each field (required, max length, valid URL, real date, salary range…). Returns *all* errors at once. |
| `HttpError.js` | An `Error` that also carries an HTTP status code and details. |
| `dates.js` | `YYYY-MM-DD` helpers: today, add days, validate a real calendar date. |
| `csv.js` | Converts rows to CSV safely (quoting, formula-injection protection). |

### `public/` (the front end)

| File | Job |
| ---- | --- |
| `index.html` | Page structure: header, dashboard cards, toolbar, results area, the `<dialog>` modal form. |
| `css/styles.css` | All styling, including status badge colours and the mobile layout. |
| `js/api.js` | The only file that calls `fetch()`. Turns HTTP errors into JavaScript errors. |
| `js/utils.js` | Helpers: safe element creation (`el`), date and money formatting, debounce. |
| `js/app.js` | Page state, rendering, and event handlers (search, filter, add, edit, delete). |

### Everything else

| Path | Job |
| ---- | --- |
| `tests/` | Automated tests (see section 9). |
| `src/db/seed.js` | The 15 sample applications, `seedDemoData()` (replace everything) and `seedIfEmpty()` (used on startup on Render). |
| `scripts/seed.js` | Tiny script behind `npm run seed`: calls `seedDemoData()`. |
| `render.yaml` | Tells Render how to build and run the app (see section 11). |
| `data/` | Where the SQLite file lives (ignored by Git, so your data is never committed). |
| `package.json` | Project name, dependencies and **npm scripts** (`start`, `dev`, `test`, `lint`, `seed`). |
| `package-lock.json` | Exact versions of every installed package, so every machine installs the same thing. |
| `eslint.config.js` | Linting rules (see section 10). |
| `.github/workflows/ci.yml` | GitHub Actions: runs lint + tests on every push. |

---

## 5. Following one request from the browser to the database and back

Let's follow what happens when you fill in the form and click **Save** to add
a new application.

**Step 1: the browser collects the form (`public/js/app.js`, `handleSubmit`)**

```js
event.preventDefault();        // stop the browser reloading the page
const data = readForm();       // { company: 'Acme', role: 'Dev', salaryMin: 50000, ... }
await api.createApplication(data);
```

`readForm()` converts empty inputs to `null` and salary text to numbers, so the
data matches what the API expects.

**Step 2: the request is sent (`public/js/api.js`)**

```js
fetch('/api/applications', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),   // objects must be turned into text to travel over HTTP
});
```

**Step 3: Express receives it (`src/app.js`)**

`express.json()` sees `Content-Type: application/json`, parses the body text
back into an object, and puts it in `req.body`. If the JSON is broken, it
throws an error that our error handler turns into a 400.

**Step 4: the router picks the route (`src/routes/applications.js`)**

```js
router.post('/', validateBody(), controller.create);
```

**Step 5: validation (`src/middleware/validateBody.js` → `src/utils/validation.js`)**

Every field is checked. If anything is wrong, it calls
`next(new HttpError(400, 'Validation failed', errors))` and the controller never
runs. If all is well, `req.body` is replaced with cleaned data (trimmed
strings, blanks turned into `null`, default status `Applied`).

**Step 6: the controller (`src/controllers/applicationsController.js`)**

```js
const application = repo.create(req.body);
res.status(201).location(`/api/applications/${application.id}`).json({ data: application });
```

**Step 7: the repository runs SQL (`src/db/applicationRepository.js`)**

```sql
INSERT INTO applications (company, role, ...) VALUES (?, ?, ...)
```

The `?` placeholders are filled in by the database driver, *separately* from
the SQL text. That is what makes SQL injection impossible here. Then it reads
the new row back (`SELECT * FROM applications WHERE id = ?`) and converts
`job_link` → `jobLink`, etc.

**Step 8: the response travels back**

`201 Created` with the saved application as JSON. In the browser,
`api.js` sees `response.ok` is true and returns the data. `app.js` closes the
modal, shows a "Application added" toast, and calls `refresh()` which reloads
both the list and the dashboard stats.

**What if something went wrong?** Say the job link was `notaurl`:

- Step 5 fails → error handler sends `400` with
  `{ error: { message, details: [{ field: 'jobLink', message: '…' }] } }`.
- `api.js` sees `response.ok` is false and **throws** an `Error` carrying `details`.
  (Important: `fetch()` itself does *not* throw on 400/500, only on network
  failures, so we must check `response.ok` ourselves.)
- `app.js` catches it and `showErrors()` puts each message under the right
  input and focuses the first invalid field.

---

## 6. The database layer

**SQLite** is a full SQL database stored in a single file. There is no
separate database server to install, which makes it perfect for a portfolio
project. We use the **`better-sqlite3`** driver, which is *synchronous*
(functions return results directly instead of Promises). That sounds slow but
is actually very fast for SQLite, because the database is a local file.

Things worth noticing:

- **Dates are stored as text `YYYY-MM-DD`.** In this format, alphabetical order
  equals date order, so `ORDER BY date_applied` and `follow_up_date < '2026-12-04'`
  just work.
- **`CHECK` constraints** in `schema.sql` mean the database itself refuses an
  invalid status, even if a bug slipped past validation. Defence in depth.
- **Parameterised queries** (`?`) for every value from the user.
- **Whitelisting** for sort columns: column names *cannot* be `?` parameters,
  so `findAll` only ever puts a column name into SQL if it is a key of
  `SORT_COLUMNS`. Anything else is rejected with a 400 by the controller.
- **`LIKE` escaping**: in SQL `LIKE`, `%` and `_` are wildcards. `escapeLike()`
  makes a search for `100%` match the literal text "100%".
- **`ORDER BY column IS NULL, column DESC`**: puts rows without a date
  (Wishlist items) at the bottom, whichever direction you sort.
- **Indexes** on `status`, `date_applied` and `follow_up_date` make filtering
  and sorting fast once there are many rows.
- **Transactions** in `seedDemoData()` make inserting 15 rows all-or-nothing
  (and faster).

Why a **repository**? If you later move to PostgreSQL, only this file changes.
Controllers keep calling `repo.findAll()` without knowing what is underneath.

---

## 7. Validation and error handling

### Validation

Never trust input from the client. Even if the front end checks the form, anyone
can send requests with `curl` or Postman. So the **server is the source of truth**;
the browser check in `handleSubmit` is only for quick feedback.

`validateApplication()` in `src/utils/validation.js`:

- collects **all** errors instead of stopping at the first, so the user can
  fix everything in one go;
- **cleans** data: trims strings and turns `""` into `null`;
- rejects **unknown fields** (a typo like `compnay` would otherwise be ignored);
- supports **partial** mode for `PATCH`, where only the fields sent are checked.

One rule needs the database: for a `PATCH` that only sends `salaryMin`, we must
compare it with the `salaryMax` *already stored*. That check lives in the
controller's `update()` because only it has loaded the existing row.

### Centralized error handling

Without a central handler, every route would need its own `try/catch` and its
own error format, and they would drift apart. Instead:

1. Anywhere in the code: `throw new HttpError(404, 'Application with id 9 not found')`.
2. Express catches it and calls `errorHandler(err, req, res, next)`.
3. The handler picks the status code and sends `{ error: { message, details } }`.
4. Unknown errors become a generic 500 and are logged on the server. The stack
   trace is **not** sent to the client because it could reveal internal details.

---

## 8. The front end

No framework, just the browser's built-in APIs. The structure still follows the
same ideas frameworks like React use:

- **State**: one `state` object (`filters`, `view`, `applications`, `editingId`).
- **Render functions**: `renderStats()`, `renderTable()`, `renderCards()` build
  the DOM from the state.
- **Events update the state, then re-render**: typing in search changes
  `state.filters.search` and reloads the list.

Notable techniques:

- **XSS protection**: the `el()` helper always uses `textContent`, never
  `innerHTML`. If a company is named `<img src=x onerror=alert(1)>`, it is shown
  as text, not executed.
- **Debounce**: search waits 250 ms after you stop typing before calling the
  API, instead of firing one request per key press.
- **`<dialog>`**: the native HTML modal gives us the dark backdrop, focus
  handling and the Escape key for free.
- **Responsive design**: CSS Grid with `repeat(auto-fit, minmax(200px, 1fr))`
  fits as many columns as there is room for. Under 720 px wide, a media query
  changes the layout and `app.js` (via `matchMedia`) switches to card view,
  because a wide table does not fit on a phone.
- **ES modules** (`<script type="module">`, `import`/`export`) split the code
  into files without any build tool.
- **CSV export** is a normal link (`<a href="/api/applications/export?...">`)
  whose URL is updated with the current filters. The server's
  `Content-Disposition: attachment` header makes the browser download it.

---

## 9. How the tests work

Run them with `npm test`.

**Jest** is the test runner: it finds files ending in `.test.js`, runs them, and
reports passes/failures. Its building blocks:

```js
describe('POST /api/applications', () => {          // a group of related tests
  beforeEach(resetDb);                              // runs before EACH test: clean slate
  test('creates an application', async () => {      // one test case
    const res = await api().post('/api/applications').send({ company: 'A', role: 'B' });
    expect(res.status).toBe(201);                   // an assertion: fails the test if false
  });
});
```

**Supertest** sends HTTP requests to the Express app **without starting a real
server**. That is the reason `app.js` (builds the app) is separate from
`server.js` (listens on a port): tests import `createApp()` directly.

**Test database**: Jest sets `NODE_ENV=test`, so `config.js` uses `':memory:'`,
an SQLite database that lives only in RAM. Every test file gets its own fresh
copy, and `beforeEach(resetDb)` empties the table before each test. Tests are
**independent**: they never rely on the order they run in or on each other's data.

**Test helpers** (`tests/helpers.js`):

- `buildApplication(overrides)` returns valid data so each test only spells
  out the field it is testing (`buildApplication({ status: 'Ghosted' })`).
- `insert()` adds rows directly through the repository: quicker than HTTP for setup.

**What is tested** (a QA mindset):

- **Happy paths**: create, read, update, delete, filter, search, sort, export, stats.
- **Validation**: each rule, including all errors returned together.
- **Edge cases / boundaries**: leap day `2024-02-29` (valid) vs `2023-02-29`
  (invalid); follow-up exactly 7 days away (included) vs 8 (excluded); empty
  database (no division by zero in response rate); deleting the same item twice.
- **Security**: SQL-looking input stored as plain text, SQL injection via the
  sort parameter rejected, `%` in search treated literally, CSV formula injection.
- **Robustness**: malformed JSON, body too large, unknown routes, invalid ids.

`test.each([...])` runs the same test with several inputs: a clean way to
cover many invalid values without copy-pasting.

`npm run test:coverage` shows which lines the tests executed. Coverage is
~96%, but remember: 100% coverage does not mean bug-free; it only means every
line ran at least once.

**Dates in tests**: the stats depend on "today". Instead of hard-coding dates
that would break tomorrow, tests compute them with the same helpers:
`addDays(today(), 7)`.

---

## 10. Linting and CI

**ESLint** (`npm run lint`) reads the code without running it and flags likely
bugs: unused variables, `==` instead of `===`, using an undefined variable…
`eslint.config.js` tells it which files run in Node (CommonJS `require`), in the
browser (ES modules), and in Jest (where `describe`/`expect` exist).

**Continuous Integration** (`.github/workflows/ci.yml`): on every push, GitHub
starts fresh virtual machines (Linux and Windows, Node 22 and 24), runs
`npm ci` (a clean install from the lock file), `npm run lint` and `npm test`. A
red ❌ on a commit means something broke, before anyone has to find it by hand.

---

## 11. Deployment on Render

**Deploying** means running the app on a computer on the internet instead of
your laptop. Render is a hosting platform with a free plan. The step-by-step
clicks are in [DEPLOYMENT.md](DEPLOYMENT.md). This section explains the ideas.

**One service does everything.** Because Express serves the front-end files
with `express.static('public')` *and* answers `/api/...`, a single process is
the whole app. There is no front-end build step (no React/Vite), so "building"
is just `npm ci`.

**`render.yaml` is "infrastructure as code".** Instead of clicking settings in
a dashboard (and forgetting them), the build command, start command, health
check and environment variables live in a file in the repository, reviewed
and versioned like code.

**Environment variables configure the app per environment.** The same code
runs locally, in CI and on Render; only the environment differs:

| Variable | Locally | On Render | Read in |
| -------- | ------- | --------- | ------- |
| `PORT` | not set → 3000 | set by Render (10000) | `src/config.js` |
| `HOST` | not set → Node's default | `0.0.0.0` | `src/config.js` |
| `NODE_ENV` | not set | `production` | npm, Express |
| `SEED_DEMO_DATA` | not set → off | `true` | `src/server.js` |

A server that hard-codes `app.listen(3000)` often fails on hosting platforms,
because the platform decides the port and only forwards traffic to that one.

**The free disk is ephemeral.** Free Render services lose their files on every
restart or deploy, and they "sleep" (stop) after ~15 minutes without visitors.
So the SQLite file starts empty again. `seedIfEmpty()` runs on startup and
inserts the demo data only when the table is empty, so a demo is always
populated but real data (e.g. on a persistent disk) is never overwritten.
There is a test for exactly that rule in `tests/seed.test.js`.

**Health checks.** Render calls `GET /api/health` after starting the app. If it
does not answer `200`, Render keeps the previous version running instead of
switching visitors to a broken one.

**Production installs skip dev tools.** With `NODE_ENV=production`, `npm ci`
does not install `devDependencies` (Jest, ESLint, Supertest): they are only
needed to develop and test, not to run the app.

---

## 12. Exercises to practise

Small changes to cement your understanding (write a test first for each!):

1. Add a `priority` field (Low / Medium / High): schema, validation, repository mapping, form, tests.
2. Add `?status=Applied,Interview` (multiple statuses) to the list endpoint.
3. Add pagination: `?page=2&limit=10`, returning `total` alongside `data`.
4. Add a "days since applied" column to the table.
5. Add an endpoint `GET /api/stats/weekly` returning applications per week.
6. Write a Playwright end-to-end test that adds an application through the UI.

---

## 13. 10 interview questions with answers

**1. Walk me through what happens when a user adds an application.**

The form's submit handler prevents the default page reload, reads the inputs
into an object and calls `fetch` with `POST /api/applications` and a JSON body.
Express's `express.json()` middleware parses the body into `req.body`. The
router sends it through a validation middleware, which either rejects it with a
400 and a list of field errors, or replaces `req.body` with cleaned data. The
controller calls the repository, which runs a parameterised `INSERT` and reads
the row back. The controller responds `201 Created` with a `Location` header
and the new record. The front end closes the modal, shows a toast and refreshes
the list and the stats.

**2. Why did you separate routes, controllers and the repository?**

Separation of concerns. Routes only map URLs to handlers; controllers decide
what to do; the repository is the only place with SQL. Each file is small and
has one reason to change. If I switched from SQLite to PostgreSQL, only the
repository would change. It also makes testing and reading the code easier:
when there is a SQL bug, I know exactly which file to open.

**3. How do you prevent SQL injection?**

All values go into queries as `?` parameters, which the driver sends separately
from the SQL text, so input can never become SQL code. The one thing that cannot
be a parameter is a column name for `ORDER BY`, so I validate `sort` against a
whitelist and return 400 for anything else. I have tests that send SQL-looking
input in a field and in the sort parameter.

**4. What is middleware in Express? Give examples from your project.**

A function `(req, res, next)` that runs in order before the final handler; it can
modify the request, end the response, or pass an error on with `next(err)`.
Examples: `express.json()` parses bodies, `express.static()` serves the front
end, `validateId` and `validateBody` check input, `notFound` creates 404s, and
`errorHandler` (four arguments) formats every error as JSON.

**5. Why have a centralized error handler?**

Consistency and less repetition. Every error response has the same shape, so
the front end can handle all of them with one piece of code. Controllers just
`throw new HttpError(404, ...)`. Unexpected errors are logged on the server and
return a generic 500 without the stack trace, so we do not leak internals.

**6. What is the difference between PUT and PATCH, and how did you implement them?**

PUT replaces the whole resource, so required fields must be present and missing
optional fields are cleared. PATCH changes only the fields sent. Both use the
same controller, but the validation middleware runs in "partial" mode for PATCH.
A subtle case: with PATCH, someone can send only `salaryMin`, so the controller
checks it against the stored `salaryMax`. I have a test for exactly that.

**7. Which HTTP status codes does your API return and why?**

201 for create (with a `Location` header), 200 for reads and updates, 204 for
delete because there is no body to return. 400 for invalid input (bad body,
invalid id, invalid query parameters, malformed JSON), 404 when the id does not
exist or the route is unknown, 413 when the body is too large, and 500 for
unexpected errors. I check the id format before checking existence, so `/abc`
is a 400, not a 404.

**8. How did you test the API, and how do you keep tests independent?**

Jest with Supertest, which sends requests to the Express app in memory without
opening a port. Tests use an in-memory SQLite database, and `beforeEach` empties
the table, so every test starts from a known state and can run in any order.
A `buildApplication()` helper creates valid data so each test only changes the
field it cares about. I covered happy paths, each validation rule, boundaries
(leap days, the 7-day window edges, empty database) and security cases. CI runs
lint and all tests on Linux and Windows on every push.

**9. How is the response rate calculated, and what edge cases did you think about?**

Applications that got a reply (Interview, Offer or Rejected) divided by
applications actually sent (everything except Wishlist), rounded to one
decimal. Wishlist is excluded because those were never sent and would lower the
rate unfairly. With no sent applications, the rate is 0 instead of dividing by
zero (`NaN`). Tests cover the maths, the rounding (1/3 → 33.3) and the empty case.

**10. What security measures did you take in the front end and export?**

User data is always inserted with `textContent`, never `innerHTML`, which
prevents XSS. Job links open with `rel="noopener noreferrer"`, and the server
only accepts `http`/`https` links, so a `javascript:` URL cannot be stored. The
CSV export prefixes values starting with `=`, `+`, `-` or `@` with a quote so
Excel does not run them as formulas (CSV injection). On the server, the JSON body
size is limited and the `X-Powered-By` header is disabled.

**Bonus: what would you improve next?**

Authentication so each user has their own data, pagination for large lists,
Playwright end-to-end tests for the UI, an OpenAPI spec, a status history per
application, and a persistent database for the hosted version (a Render disk
or PostgreSQL), since the free tier resets its data.

**Bonus: how is it deployed?**

As one Render web service defined in `render.yaml`: `npm ci` to build,
`npm start` to run, a health check on `/api/health`, and `PORT` taken from the
environment. The free tier has no persistent disk, so on startup the server
seeds demo data when the SQLite database is empty. That gives visitors a
realistic demo without paying for a database, and it never overwrites data
that already exists.
