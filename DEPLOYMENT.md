# Deploying JobTrack to Render (free)

This guide puts JobTrack online for free at an address like
`https://jobtrack-xxxx.onrender.com`, so you can link it from your resume or
LinkedIn. One Render **web service** runs the Express server, which serves both
the API (`/api/...`) and the front end (`public/`). You don't need Docker or a
separate database service.

## How it works on the free tier

| Thing | What happens | Why it's fine for a portfolio demo |
| ----- | ------------ | ---------------------------------- |
| **Database** | SQLite file at `data/jobtrack.db` inside the service | No separate database to set up or pay for |
| **Disk** | Free services have **no persistent disk**: the file is wiped on every restart and redeploy | `SEED_DEMO_DATA=true` makes the server add 15 sample applications whenever it starts with an empty database |
| **Sleeping** | After ~15 minutes with no visitors the service goes to sleep. The next visit wakes it in about 30-60 seconds | Visitors see a loading screen once, then it is fast |
| **Data** | Changes visitors make last until the next sleep, restart or deploy, then the demo data comes back | Every visitor gets a clean, realistic demo |

> **Don't store real data on the free demo.** It will disappear. Use your local
> copy (`npm start` on your PC) for your real job hunt.

## Step by step

### 1. Make sure the code is on GitHub

The repository must contain `render.yaml` on the `main` branch. (It does.)
Check that the latest **CI** run on GitHub (the **Actions** tab) has a green ✔.

### 2. Create a Render account

1. Go to <https://render.com> and click **Get Started for Free**.
2. Choose **Sign up with GitHub**. This lets Render see your repositories.
   No credit card is needed for the free plan.

### 3. Create the service from the Blueprint

1. In the Render dashboard, click **New +** (top right) → **Blueprint**.
2. Under **Connect a repository**, find **Jobtrack** and click **Connect**.
   - If it isn't listed, click **Configure account** / **Connect GitHub** and
     give Render access to the `Jobtrack` repository, then come back.
3. Render reads `render.yaml` and shows one service: **jobtrack** (Web Service, Free).
   - Give the Blueprint a name if asked (e.g. `jobtrack`).
4. Click **Apply** (or **Deploy Blueprint**).

> **Alternative (no Blueprint):** **New +** → **Web Service** → pick the repo, then set
> *Language* `Node`, *Branch* `main`, *Build Command* `npm ci`,
> *Start Command* `npm start`, *Instance Type* **Free**, and under
> *Environment Variables* add `NODE_VERSION=22`, `NODE_ENV=production`,
> `HOST=0.0.0.0`, `SEED_DEMO_DATA=true`. In *Advanced*, set *Health Check Path*
> to `/api/health`.

### 4. Watch the first deploy

1. Click the **jobtrack** service, then the **Logs** tab (or **Events** → the latest deploy).
2. The build runs `npm ci` (about 1-2 minutes). Then you should see:
   ```
   Database was empty: added 15 demo applications.
   JobTrack is running on port 10000 (http://localhost:10000)
   ```
   (The `localhost` in that line refers to inside Render's container. Use the public URL below.)
3. Wait for the status to change to **Live** (green).

### 5. Open your app

The URL is at the top of the service page, e.g. `https://jobtrack-abcd.onrender.com`.

- `https://<your-url>/` shows the dashboard with demo data.
- `https://<your-url>/api/health` should return `{"status":"ok"}`.
- `https://<your-url>/api/applications` returns the API's JSON.

Paste the URL into the README (see *Live demo* there) so visitors can find it.

### 6. Updating the site

Every push to `main` triggers a new deploy automatically (`autoDeploy: true`).
Because CI runs on the same push, check the **Actions** tab is green. If you
ever push broken code, Render keeps the previous version running when the
health check fails.

## Troubleshooting

| Problem | What to check |
| ------- | ------------- |
| Build fails at `npm ci` | The **Logs** tab shows the error. Make sure `package-lock.json` is committed and `NODE_VERSION` is `22` (or 24). |
| Deploy stuck / "Timed out" | The app must use Render's `PORT`. It does via `src/config.js`. Check `HOST=0.0.0.0` is set. |
| Page shows no applications | Check the log says `added 15 demo applications`, and that `SEED_DEMO_DATA` is exactly `true`. |
| First visit is very slow | Normal on the free plan: the service was asleep. Wait up to a minute. |
| My changes disappeared | Expected on the free plan (no persistent disk). See the table at the top. |

## Optional: keeping data permanently

If you later want data that survives restarts, either upgrade the service to a
paid plan and attach a **Persistent Disk** mounted at `/var/data`, then set
`DB_PATH=/var/data/jobtrack.db` and `SEED_DEMO_DATA=false`; or move to a hosted
database such as Render PostgreSQL (only `src/db/` would need to change).
