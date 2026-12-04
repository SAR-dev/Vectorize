# Environment variables

Vectorize reads one root `.env` file in development. Docker and hosted deployments should provide
the same variables through the platform's environment settings. Values are validated at startup by
`packages/config` (see `packages/config/src/env.ts`), and an invalid or missing required value stops
the process with a clear error.

Use [`../.env.example`](https://github.com/SAR-dev/Vectorize/blob/develop/.env.example) as the
starting point:

```bash
cp .env.example .env
pnpm app:url http://localhost:3000   # set APP_URL without editing by hand
pnpm db:reset --yes --seed           # wipe local schema, migrate, and seed (destructive)
```

The admin UI, invitation emails, PWA metadata, and magic links all use `APP_URL`, so keep it in
sync with the origin users actually open.

## Core

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NODE_ENV` | no | `development` | `development`, `test`, or `production`. Affects production mail guards and the service-worker registration. |
| `DATABASE_URL` | **yes** | — | PostgreSQL connection string, e.g. `postgres://app:app@localhost:5432/app`. |
| `APP_URL` | **yes** | — | Public origin used in magic links, invitations, metadata, and PWA URLs. Must be an absolute `http(s)` URL. Change it with `pnpm app:url <url>`. |
| `APP_SECRET` | **yes** | — | At least 32 characters. Encrypts import credentials and TOTP secrets, and signs session tokens. Rotating it invalidates sessions and encrypted secrets. |
| `INITIAL_ADMIN_EMAIL` | no | — | Bootstrap admin address when the instance has **zero** users. `pnpm db:seed` also creates this account as admin. Existing databases are unaffected. |
| `MOCK_MODE` | no | `false` | Runs the app against an in-memory PGlite fixture database with mock auth and SSE. Use `pnpm dev:mock`; rejected in production. See [Mock server](/mock-server). |

## Authentication and email

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `ALLOWED_EMAIL_DOMAINS` | no | empty | Comma-separated domain allowlist for **admin invitations**. Empty means admins may invite any domain. It does not create accounts by itself; sign-in is invite-only. |
| `SESSION_TTL_DAYS` | no | `30` | Sliding session lifetime, 1–365 days. |
| `LOGIN_TOKEN_TTL_MINUTES` | no | `15` | Magic-link and six-digit-code lifetime, 1–120 minutes. |
| `SMTP_URL` | conditional | — | SMTP connection string, e.g. `smtp://localhost:1025`. Required when `MAIL_DEV_LOG=false`. |
| `MAIL_FROM` | **yes** | — | From header for sign-in, invitation, and notification email. |
| `MAIL_DEV_LOG` | no | `false` | `true` prints email contents to the server log instead of sending. In production this additionally requires `ALLOW_INSECURE_MAIL_LOG=true`. |
| `ALLOW_INSECURE_MAIL_LOG` | no | unset | **Dangerous.** Permits `MAIL_DEV_LOG=true` in production so sign-in links appear in logs. Use only for a short-lived demo; remove before real users. |

Magic links and invitations are sent only after a valid request. Unknown addresses receive the same
generic response and no email.

## Storage

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `STORAGE_DRIVER` | no | `local` | `local` in v1. `s3` is reserved by the schema but the S3 driver is not shipped yet. |
| `STORAGE_LOCAL_PATH` | no | `/data/files` | Directory for uploaded attachments. Docker mounts this as a volume. On Vercel `/tmp` is ephemeral. |
| `MAX_UPLOAD_MB` | no | `25` | Per-file upload limit, 1–1024 MB. Reverse proxies may impose a lower body limit. |
| `S3_ENDPOINT` | no | — | Reserved for the S3 driver. |
| `S3_BUCKET` | conditional | — | Required only if `STORAGE_DRIVER=s3`; the driver is not implemented in v1. |
| `S3_REGION` | conditional | — | Same as above. |
| `S3_ACCESS_KEY_ID` | conditional | — | Same as above. |
| `S3_SECRET_ACCESS_KEY` | conditional | — | Same as above. |
| `S3_FORCE_PATH_STYLE` | no | `false` | Reserved for S3-compatible providers. |

## Instance and logging

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `INSTANCE_TIMEZONE` | no | `UTC` | Default display timezone for the instance. Timestamps are stored in UTC. |
| `DEFAULT_LOCALE` | no | `en` | `en` or `ja`; used for the seeded admin and new-profile defaults. |
| `LOG_LEVEL` | no | `info` | `fatal`, `error`, `warn`, `info`, `debug`, or `trace`. |

## Importer CLI

These are read directly by the worker CLI (`pnpm --filter @app/worker cli import:confluence`) and
are not part of the web runtime schema:

| Variable | Required | Purpose |
|---|---|---|
| `ATLASSIAN_EMAIL` | for a real tenant | Atlassian account email for the Confluence API. |
| `ATLASSIAN_TOKEN` | for a real tenant | Atlassian API token. Never commit it or place it in mapping config. |
| `APP_SECRET` | **yes** | Encrypts importer credentials into `import_secrets` for the run. |

Fixture and dry-run imports need no Atlassian credentials. Prefer passing credentials for a single
run rather than exporting them permanently.

## Examples

Local development:

```env
NODE_ENV=development
DATABASE_URL=postgres://app:app@localhost:5432/app
APP_URL=http://localhost:3000
APP_SECRET=dev-only-change-me-0123456789abcdef0123456789abcdef
INITIAL_ADMIN_EMAIL=admin@example.com
SMTP_URL=smtp://localhost:1025
MAIL_FROM="Vectorize <noreply@example.com>"
MAIL_DEV_LOG=true
ALLOWED_EMAIL_DOMAINS=
STORAGE_DRIVER=local
STORAGE_LOCAL_PATH=./data/files
DEFAULT_LOCALE=en
```

Production (SMTP and HTTPS required):

```env
NODE_ENV=production
DATABASE_URL=postgres://user:password@db.example.com:5432/vectorize
APP_URL=https://vectorize.example.com
APP_SECRET=<32+ random bytes, base64 or hex>
INITIAL_ADMIN_EMAIL=admin@example.com
SMTP_URL=smtps://user:password@smtp.example.com:465
MAIL_FROM="Vectorize <noreply@example.com>"
MAIL_DEV_LOG=false
ALLOWED_EMAIL_DOMAINS=example.com
STORAGE_DRIVER=local
STORAGE_LOCAL_PATH=/data/files
SESSION_TTL_DAYS=30
LOGIN_TOKEN_TTL_MINUTES=15
INSTANCE_TIMEZONE=Asia/Tokyo
DEFAULT_LOCALE=ja
LOG_LEVEL=info
```

## Notes

- Changing `APP_URL` does not migrate existing sessions; users may need to sign in again if the
  origin changes. Run `pnpm app:url <url>` and restart web and worker.
- Rotating `APP_SECRET` makes existing encrypted import credentials and TOTP secrets unreadable.
  Disable/re-enroll TOTP and re-run imports with fresh credentials.
- Vercel: add variables in Project → Settings → Environment Variables. The worker/scheduler is not
  deployed there, so email, import commits, and maintenance jobs need a separate host.
- Never commit `.env`, SMTP passwords, Atlassian tokens, or `APP_SECRET`.
