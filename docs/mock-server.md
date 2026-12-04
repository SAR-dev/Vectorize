# Mock server

The mock server runs the full web app without PostgreSQL or Mailpit. It uses an in-process
Postgres-compatible database (PGlite), seeds a small workspace, injects a signed-in admin session,
and provides mock auth and SSE.

It is for local UI work, screenshots, demos, and the mock e2e suite. It is not a production mode.

## Start it

```bash
pnpm install
pnpm dev:mock
```

Open `http://localhost:3000`.

The command starts Next.js with:

- `MOCK_MODE=true`
- a seeded in-memory PGlite database
- a signed-in `admin@example.com` session
- the demo `DEMO` project and `DOCS` space
- mock auth and mock SSE

No Docker services are required.

### Sign in

The app is already signed in as the mock admin. You can still open `/login` to exercise the flow:

- email: any address, for example `admin@example.com`
- code: `000000`

The mock auth router returns a fixed code and never sends email. Magic-link tokens are accepted in
mock mode too. Two-factor authentication is not required by the seeded mock session.

### Stop or reset

Stop the process with `Ctrl+C`. All data is in memory and resets on the next start. Uploaded files are
written to `.mock-files/`, which is gitignored.

## What is seeded

- `admin@example.com` as an active instance admin with a session
- `DEMO` project with three workflow statuses and six issues, including Japanese samples
- `DOCS` space with three pages, including Japanese samples
- memberships for the mock admin

Mutations work normally against the in-memory database. Create an issue, move a board card, edit a
page, or change settings; restarting clears the changes.

## Mock e2e

Run the dedicated mock smoke suite with no database or mail containers:

```bash
pnpm test:e2e:mock
```

CI runs the same suite in the separate `mock-e2e` job, with no PostgreSQL or Mailpit services.

Playwright starts the app on port `3100` with `MOCK_MODE=true`. Stop `pnpm dev:mock` first, because
Next.js allows one dev server per app directory. To reuse a running mock server instead:

```bash
E2E_BASE_URL=http://localhost:3000 pnpm test:e2e:mock
```

The suite checks:

- the seeded Home and project/summary flow
- mock sign-in with code `000000`
- list quick add, board, backlog, and timeline
- Japanese search
- notifications, profile, and admin pages
- the space page editor
- the mock SSE stream

## Direct Next.js startup

`pnpm dev:mock` sets the needed values. If you start Next directly, set them yourself:

```bash
MOCK_MODE=true \
DATABASE_URL=postgres://mock/vectorize \
APP_URL=http://localhost:3000 \
APP_SECRET=mock-only-secret-0123456789abcdef0123456789 \
INITIAL_ADMIN_EMAIL=admin@example.com \
MAIL_FROM="Vectorize <noreply@example.com>" \
MAIL_DEV_LOG=true \
ALLOWED_EMAIL_DOMAINS=example.com \
STORAGE_DRIVER=local \
STORAGE_LOCAL_PATH=.mock-files \
pnpm --filter @app/web exec next dev -p 3000
```

Use `MOCK_MODE=true`. The environment schema rejects `MOCK_MODE=1` even though the internal helper
also accepts it.

## Where it lives

| Path | Role |
|---|---|
| `scripts/mock-server.mjs` | Starts Next with mock environment defaults. |
| `packages/mock-db/src/index.ts` | Creates PGlite, applies migrations, and seeds the workspace. |
| `apps/web/src/instrumentation.ts` | Initializes the mock database before the first request. |
| `apps/web/src/server/mock-db.ts` | Owns the mock database handle and mock session. |
| `apps/web/src/server/db.ts` | Chooses PGlite in mock mode and PostgreSQL otherwise. |
| `apps/web/src/server/session.ts` | Injects the mock admin session. |
| `apps/web/src/server/context.ts` | Uses the mock session for tRPC. |
| `apps/web/src/server/routers/auth.ts` | Provides mock request/verify behavior and code `000000`. |
| `apps/web/src/app/api/events/route.ts` | Serves the mock project event and heartbeat instead of LISTEN/NOTIFY. |
| `e2e/mock.spec.ts` | End-to-end smoke coverage for mock mode. |

## Limitations

- Mock mode is disabled when `NODE_ENV=production`; `parseEnv` rejects it.
- Data is ephemeral and single-process. It is not a shared demo database.
- Only the mock admin is seeded; multi-user permission scenarios still need PostgreSQL.
- The SSE endpoint sends an initial project event and heartbeats. It does not broadcast every
  mutation across tabs.
- The worker, background jobs, SMTP delivery, and the importer CLI are not started by
  `pnpm dev:mock`.
- PGlite follows PostgreSQL closely, but integration tests against real PostgreSQL remain the
  authority for database edge cases.

## Troubleshooting

**`Mock database is not initialized`**

Start with `pnpm dev:mock`, not `pnpm dev`. Plain Next startup has no mock database initializer.

**Port 3000 is already in use**

Stop the normal dev server first. To use another port:

```bash
PORT=3101 APP_URL=http://localhost:3101 pnpm dev:mock
```

**`MOCK_MODE cannot be enabled in production`**

Mock mode is intentionally unsafe for production. Use a development or test `NODE_ENV`.

**Changes disappeared**

PGlite is in memory. Restarting the mock server reseeds the original fixtures.
