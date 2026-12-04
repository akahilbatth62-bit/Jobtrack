# JobTrack

[![CI](https://github.com/akahilbatth62-bit/Jobtrack/actions/workflows/ci.yml/badge.svg)](https://github.com/akahilbatth62-bit/Jobtrack/actions/workflows/ci.yml)

**JobTrack** is a full-stack job application tracker. Log every application,
move it through your pipeline (Wishlist → Applied → Interview → Offer / Rejected),
see your response rate at a glance, and never miss a follow-up.

It is built with **Node.js, Express and SQLite** on the back end and plain
**HTML, CSS and JavaScript** (no framework) on the front end, and has a
**Jest + Supertest** test suite of 90 API and unit tests that runs on every push
via GitHub Actions.

**Live demo:** _add your Render URL here after deploying, e.g. `https://jobtrack-xxxx.onrender.com`_
(free tier: the first visit may take ~1 minute to wake up, and demo data resets on restart).

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/akahilbatth62-bit/Jobtrack)

> New to the codebase or re-learning web development? Read **[LEARNING.md](LEARNING.md)**:
> a step-by-step walkthrough of how everything works, plus interview questions.

---

## Screenshots

> _Placeholder: replace these with your own screenshots (run `npm run seed` first for sample data)._

| Dashboard (desktop) | Mobile | Form validation |
| --- | --- | --- |
| ![Dashboard](docs/screenshots/dashboard-desktop.png) | ![Mobile view](docs/screenshots/mobile.png) | ![Validation errors](docs/screenshots/form-validation.png) |

---

## Features

- **Full CRUD REST API** for job applications: company, role, location, job link,
  date applied, status, salary range, contact name, notes and follow-up date.
- **Validation with clear messages**: every problem in a request is reported at once,
  per field, with the correct HTTP status code (`400`, `404`, `413`, …).
- **Filter, search and sort**: filter by status, search company/role
  (case-insensitive), sort by date applied (newest or oldest first).
- **Dashboard**: total applications, count per status, response rate,
  follow-ups due in the next 7 days and overdue follow-ups.
- **Responsive UI**: table view or card view on desktop, automatic card view on
  phones, colour-coded status badges, add/edit form in an accessible modal.
- **CSV export** of the current (filtered) list, Excel-friendly, with protection
  against CSV formula injection.
- **Seed script** with 15 realistic sample applications.
- **Quality tooling**: centralized error handling, ESLint, 90 automated tests
  (~96% coverage), and CI on Linux + Windows.

## Tech stack

| Layer      | Technology |
| ---------- | ---------- |
| Runtime    | Node.js 22 LTS |
| Web server | Express 5 |
| Database   | SQLite via `better-sqlite3` |
| Front end  | Vanilla HTML, CSS, JavaScript (ES modules) |
| Testing    | Jest, Supertest |
| Linting    | ESLint 10 (flat config) |
| CI         | GitHub Actions |

## Project structure

```
Jobtrack/
├── src/
│   ├── server.js            # Entry point: opens the DB and starts listening
│   ├── app.js               # Builds the Express app (middleware + routes)
│   ├── config.js            # Port and database path from environment variables
│   ├── constants.js         # Allowed statuses, shared everywhere
│   ├── routes/              # URL → handler mapping
│   ├── controllers/         # What each endpoint does
│   ├── middleware/          # Validation, 404 and central error handler
│   ├── db/                  # Schema, connection, and all SQL (repository)
│   └── utils/               # Validation rules, dates, CSV, HttpError
├── public/                  # Front end served as static files
│   ├── index.html
│   ├── css/styles.css
│   └── js/ (app.js, api.js, utils.js)
├── tests/                   # Jest + Supertest tests
├── scripts/seed.js          # npm run seed (data lives in src/db/seed.js)
├── render.yaml              # Render deployment Blueprint
├── docs/screenshots/
└── .github/workflows/ci.yml
```

---

## Getting started on Windows

### 1. Install the tools (one time)

1. **Node.js 22 LTS** (or newer): download the Windows installer (`.msi`) from
   <https://nodejs.org> and run it with the default options.
2. **Git for Windows**: <https://git-scm.com/download/win>.

Open a new **PowerShell** or **Command Prompt** window and check both are installed:

```bash
node -v
```

```bash
git --version
```

`node -v` should print `v22.x.x` or higher.

### 2. Get the code and install dependencies

```bash
git clone https://github.com/akahilbatth62-bit/Jobtrack.git
```

```bash
cd Jobtrack
```

```bash
npm install
```

> `npm install` downloads a pre-built `better-sqlite3` binary for Windows, so no
> C++ compiler or Visual Studio is needed. If it ever fails with a `node-gyp`
> error, the download was probably blocked (VPN/proxy) or your Node version is
> not supported: use Node 22, 24 or 26 and try again.

### 3. Add sample data (optional) and start the app

```bash
npm run seed
```

```bash
npm start
```

Open <http://localhost:3000> in your browser. Stop the server with `Ctrl + C`.

The database is a single file, `data\jobtrack.db`, created automatically on first run.
Delete it to start from scratch.

### npm scripts

| Command          | What it does |
| ---------------- | ------------ |
| `npm start`      | Start the server on port 3000 |
| `npm run dev`    | Start with auto-restart when you save a file (`node --watch`) |
| `npm test`       | Run all tests |
| `npm run test:coverage` | Run tests and print a coverage report |
| `npm run lint`   | Check code style and common mistakes with ESLint |
| `npm run seed`   | **Replace** all data with 15 sample applications |

### Configuration

| Variable  | Default            | Purpose |
| --------- | ------------------ | ------- |
| `PORT`    | `3000`             | Port the server listens on |
| `DB_PATH` | `data/jobtrack.db` | SQLite file location (tests use an in-memory DB) |
| `HOST`    | Node's default     | Network interface to listen on (`0.0.0.0` on Render) |
| `SEED_DEMO_DATA` | `false`     | `true` = add the 15 demo applications on startup **if the database is empty** |

To use another port in PowerShell: `$env:PORT=4000; npm start`
(Command Prompt: `set PORT=4000 && npm start`).

---

## Deploying to Render (free)

JobTrack deploys as a **single Render web service**: Express serves both the API
and the front end, and there is no front-end build step. `render.yaml` holds the whole setup:

- `npm ci` to build, `npm start` to run, health check on `/api/health`;
- `PORT` is provided by Render and read from the environment;
- SQLite lives on the service's own disk. The free tier wipes that disk on
  restart, so `SEED_DEMO_DATA=true` re-adds the demo data whenever the database is empty.

Step-by-step instructions for beginners: **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## API reference

Base URL: `http://localhost:3000/api`. All request and response bodies are JSON
(except the CSV export).

| Method   | Endpoint                       | Description                         | Success | Errors |
| -------- | ------------------------------ | ----------------------------------- | ------- | ------ |
| `GET`    | `/health`                      | Server health check                 | 200     | – |
| `GET`    | `/applications`                | List applications (filter/search/sort) | 200  | 400 |
| `GET`    | `/applications/:id`            | Get one application                 | 200     | 400, 404 |
| `POST`   | `/applications`                | Create an application               | 201     | 400, 413 |
| `PUT`    | `/applications/:id`            | Replace an application (full update)| 200     | 400, 404 |
| `PATCH`  | `/applications/:id`            | Update some fields                  | 200     | 400, 404 |
| `DELETE` | `/applications/:id`            | Delete an application               | 204     | 400, 404 |
| `GET`    | `/applications/export`         | Download as CSV (same filters as list) | 200  | 400 |
| `GET`    | `/stats`                       | Dashboard statistics                | 200     | – |

### Query parameters for `GET /applications` and `/applications/export`

| Param    | Values                                                   | Default       |
| -------- | -------------------------------------------------------- | ------------- |
| `status` | `Wishlist`, `Applied`, `Interview`, `Offer`, `Rejected`  | all           |
| `search` | any text, matched against company and role               | –             |
| `sort`   | `dateApplied`, `company`, `followUpDate`, `createdAt`    | `dateApplied` |
| `order`  | `asc`, `desc`                                            | `desc`        |

Example: `GET /api/applications?status=Interview&search=developer&order=asc`

### Application fields

| Field          | Type             | Rules |
| -------------- | ---------------- | ----- |
| `company`      | string           | **required**, max 100 chars |
| `role`         | string           | **required**, max 100 chars |
| `status`       | string           | one of the 5 statuses; defaults to `Applied` |
| `location`     | string \| null   | max 100 chars |
| `jobLink`      | string \| null   | must be an `http://` or `https://` URL |
| `dateApplied`  | string \| null   | `YYYY-MM-DD`, a real date, not in the future |
| `followUpDate` | string \| null   | `YYYY-MM-DD`, a real date |
| `salaryMin`    | integer \| null  | 0 – 10,000,000 |
| `salaryMax`    | integer \| null  | 0 – 10,000,000, and ≥ `salaryMin` |
| `contactName`  | string \| null   | max 100 chars |
| `notes`        | string \| null   | max 2000 chars |

Unknown fields are rejected (to catch typos). `id`, `createdAt` and `updatedAt` are set by the server.

### Example: create an application

```bash
curl -X POST http://localhost:3000/api/applications -H "Content-Type: application/json" -d "{\"company\":\"Acme\",\"role\":\"Junior Developer\",\"status\":\"Applied\",\"dateApplied\":\"2026-11-20\"}"
```

`201 Created`:

```json
{
  "data": {
    "id": 16, "company": "Acme", "role": "Junior Developer", "status": "Applied",
    "dateApplied": "2026-11-20", "location": null, "jobLink": null,
    "salaryMin": null, "salaryMax": null, "contactName": null, "notes": null,
    "followUpDate": null, "createdAt": "2026-12-04 10:15:00", "updatedAt": "2026-12-04 10:15:00"
  }
}
```

### Error format

Every error has the same shape, produced by one central error handler:

```json
{
  "error": {
    "message": "Validation failed",
    "details": [
      { "field": "company", "message": "Company is required" },
      { "field": "jobLink", "message": "Job link must be a valid URL starting with http:// or https://" }
    ]
  }
}
```

### `GET /stats` response

```jsonc
{
  "data": {
    "total": 15,
    "byStatus": { "Wishlist": 2, "Applied": 6, "Interview": 3, "Offer": 1, "Rejected": 3 },
    "responseRate": 53.8,
    "upcomingFollowUps": [ /* applications with a follow-up today … in 7 days */ ],
    "overdueFollowUps":  [ /* applications with a follow-up date before today */ ]
  }
}
```

**Response rate** = applications with a reply (Interview, Offer or Rejected) ÷
applications actually sent (everything except Wishlist), rounded to one decimal.
Rejected applications are excluded from the follow-up lists.

---

## Running the tests

```bash
npm test
```

```bash
npm run test:coverage
```

The suite has **90 tests** in `tests/`:

| File | What it covers |
| ---- | -------------- |
| `applications.create.test.js` | Creating, defaults, trimming, every validation rule, unknown fields, SQL-looking input |
| `applications.read.test.js` | Listing, status filter, search (incl. `%` wildcards), sorting, invalid query params, get by id, invalid ids |
| `applications.update-delete.test.js` | PUT vs PATCH semantics, salary range against stored data, 404s, delete twice |
| `stats.test.js` | Empty DB, counts per status, response-rate maths and rounding, 7-day window boundaries, overdue |
| `export.test.js` | CSV headers, quoting, formula-injection protection, filters |
| `seed.test.js` | Demo data is valid, fills the dashboard, and auto-seed never overwrites data |
| `errors.test.js` | Malformed JSON, body too large, unknown routes, health check, headers |
| `unit/utils.test.js` | Date and CSV helpers in isolation |

Tests run against an **in-memory SQLite database**, so they never touch your real data.

---

## Future improvements

- User accounts and authentication (each user sees only their applications).
- Pagination for large lists.
- Kanban board view with drag-and-drop between statuses.
- Status history / timeline for each application (when it moved to Interview, etc.).
- Email or browser notifications for follow-ups.
- CSV import.
- End-to-end UI tests with Playwright.
- OpenAPI (Swagger) documentation generated from the routes.
- Persistent hosted database (Render disk or PostgreSQL) for real use online.
- Charts (applications per week, funnel by status).

## License

MIT
