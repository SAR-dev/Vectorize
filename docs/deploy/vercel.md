# Vercel deployment

**Production URL:** <https://vectorize-blond.vercel.app>

**Latest verified deployment:** `vectorize-1zru6h6cg-sayed-rafis-projects.vercel.app`, from commit
`8302a3c` (2026-12-02). Health `200`, login `200`; `/search` correctly redirects to login without a
session. Sprint 5 migrations were applied to Neon before the Sprint 5 deploy; Sprint 6 adds no
migration and `search:reindex` was run against production (0 rows).

## What is deployed

- Vercel project `vectorize` (`sayed-rafis-projects`).
- Root directory `apps/web`, framework `nextjs`, Node 22, build `pnpm build`.
- Neon Postgres store `neon-emerald-canvas` is connected through Vercel Marketplace.
- Migrations and seed have been applied to Neon. The initial admin is `admin@example.com`.
- Production magic-link verification was tested successfully: verify `200`, `auth.me` `200`, and the
  `__Host-sid` session cookie is set.

## Environment currently set

- `APP_URL=https://vectorize-blond.vercel.app`
- `APP_SECRET` — generated 32-byte hex secret
- `MAIL_FROM`, `INITIAL_ADMIN_EMAIL=admin@example.com`
- `MAIL_DEV_LOG` should be `false` in production. As a temporary demo-only fallback, set
  `ALLOW_INSECURE_MAIL_LOG=true` to permit logging sign-in links; never use this with real users.
- `STORAGE_LOCAL_PATH=/tmp/vectorize-files` (temporary; see below)
- `DATABASE_URL` and the Neon variables from the Marketplace connection

## Needs verification/action from the owner

1. **Email delivery.** Provide an SMTP URL (or an SMTP provider integration), set `SMTP_URL`, and set
   `MAIL_DEV_LOG=false`. Until then, the demo production deployment uses
   `ALLOW_INSECURE_MAIL_LOG=true`; anyone with log access can sign in, so remove this flag before
   inviting real users.
2. **File storage.** Local storage under `/tmp` is ephemeral on Vercel. Files disappear on cold
   starts/redeploys. Choose a durable store:
   - connect Vercel Blob and add a Blob storage driver, or
   - provide S3/R2 credentials and finish the S3 driver.
   Until then, treat uploads as demo-only.
3. **Worker and scheduled jobs.** `apps/worker` is not deployed to Vercel. Notification email
   coalescing, rank rebalance, sprint snapshots, trash purge, and future pg-boss jobs need a worker
   host (Fly/Render/Railway) or Vercel Cron endpoints.
4. **SSE durability.** `/api/events` uses a long-lived Postgres listener. Vercel functions have
   duration limits and connection limits; the browser reconnects, but this is not a guaranteed
   realtime channel at scale.
5. **GitHub/Vercel connection.** The project is Git-connected: `main` produces production
   deployments and `develop` produces previews. Manual deploys still work:
   ```bash
   vercel --prod --yes
   ```
6. **Database operations.** Neon backups/retention and connection limits are controlled by the
   account owner. Confirm the plan is suitable for the pilot.

## Deploy recipe

```bash
vercel pull --yes --environment production
vercel build --prod --yes
vercel deploy --prebuilt --prod --yes
```

`vercel --prod --yes` also works when the latest commit author is a Vercel team member.

## Known Vercel limitations

- Uploads, including page attachments, are stored in `/tmp` and are not durable. Space ZIP export
  skips attachments whose stored file is missing.
- The worker is not running, so no outbound notification email jobs.
- SSE may be recycled by the serverless runtime.
- The `__Host-sid` cookie requires HTTPS; Vercel provides it.
