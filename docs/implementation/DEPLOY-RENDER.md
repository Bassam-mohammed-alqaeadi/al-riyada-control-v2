# Deploying on Render

Two services plus one PostgreSQL database, all from this branch. The public website and the
panel are hidden in a production build until their switches below are set — that is deliberate,
so a build with no configuration shows only the readiness page.

## Fastest path: Blueprint (recommended)

`render.yaml` in the repository root defines all three pieces — database, API, web — on the
working branch, with every switch preset. In Render: **New → Blueprint**, pick this repository,
**Apply**. Render asks only for `APP_KEY` (generate once locally with
`php artisan key:generate --show`, keep it stable). After the API is Live, create the owner
once from its shell (step 2 below). The manual steps that follow are the same setup done by
hand, kept for reference and troubleshooting. Note the free PostgreSQL plan expires after
30 days on Render; upgrade the database plan before real use.

## 1. Database

Create a PostgreSQL instance. Its internal connection string becomes the API's `DB_URL` (Laravel's key; `DATABASE_URL` is ignored).

## 2. API service (`apps/api`, Docker)

Root directory `apps/api`, runtime Docker (the `Dockerfile` there). Environment:

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `APP_KEY` | generate once (`php artisan key:generate --show` locally) and keep it stable |
| `APP_URL` | the API service's public URL |
| `DB_URL` | the database connection string (Laravel reads `DB_URL`, not `DATABASE_URL`) |
| `DB_CONNECTION` | `pgsql` |
| `IDENTITY_ENABLED` | `true` |
| `SESSION_DRIVER` | `database` (the local disk is wiped on every redeploy) |
| `SESSION_SECURE_COOKIE` | `true` (the service is behind HTTPS) |

On every start the container discovers packages, runs `php artisan migrate --force`, then
serves on `$PORT`. A fresh database therefore needs no manual migration step.

Provision the first owner once, from the service shell:

```bash
php artisan identity:bootstrap
```

It refuses any existing organization or user without altering records. The password is entered using masked prompts. For a shell-less first deployment, set OWNER_BOOTSTRAP_EMAIL, OWNER_BOOTSTRAP_NAME and OWNER_BOOTSTRAP_PASSWORD as service secrets (not Git or argv); startup uses `--from-env --yes --no-interaction`. Remove all three immediately after the first login. Startup never resets an existing account.

For an existing active owner, use a trusted interactive service shell only:

```bash
php artisan identity:recover-owner owner@example.test
```

Supply a new temporary password twice and explicitly confirm. The command rejects staff, inactive users/organizations, non-interactive calls and reuse of the current password; revokes old sessions via session_version; clears remember token; requires a password change at next sign-in; records an audit event without secrets. A shell-less service must obtain authorized shell access for recovery, never recycle bootstrap credentials.

Release gate: the Blueprint declares `autoDeployTrigger: off` for both services. This is desired configuration, not evidence of current dashboard state. Before merging product fixes, an authorized operator must confirm both live services have auto-deploy disabled, verify the tested SHA in QA (API, PostgreSQL, web, login/recovery), and back up data. Then deploy the exact approved revision intentionally and validate health and critical journeys; do not use a blind rollback of database migrations.

Check: `GET /up` answers 200.

## 3. Web service (`apps/web`, Node)

Root directory `apps/web`. Build command `npm ci && npm run build`, start command `npm start`
(it binds `0.0.0.0` and uses the host's `$PORT`). Environment:

| Variable | Value |
| --- | --- |
| `PUBLIC_SITE` | `true` — without it `/` is the diagnostics page and public pages are 404 |
| `IDENTITY_PILOT` | `true` — without it `/admin` and `/identity` are 404 |
| `API_ORIGIN` | the API service's public URL, e.g. `https://your-api.onrender.com` |

`IDENTITY_PILOT` and `API_ORIGIN` are read **at build time** (the `/identity-api` proxy routes
are baked into the build). Set them before the first build, and trigger a rebuild — not just a
restart — after changing either one. Deploy the API first so its URL is known.

`PANEL_DESIGN_PREVIEW=true` is only for reviewing the panel design with preview data and no
backend; do not set it on the real deployment, where `IDENTITY_PILOT` already exposes the panel
against the real API.

## Known limits of this deployment

- Production visitor requests use the public API; delivery and tracking must be verified on the approved build. Development preview remains browser-local.
- Uploaded catalog media lives on the API service's local disk and is lost on redeploy until
  object storage is wired.
- The API runs on PHP's built-in server (a few workers). Fine for the pilot; move to a real
  web server before real traffic.
