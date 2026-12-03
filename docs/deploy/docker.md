# Docker deployment

The release workflow publishes two images when a `v*.*.*` tag is pushed:

```text
ghcr.io/<owner>/<repo>/web:vX.Y.Z
ghcr.io/<owner>/<repo>/worker:vX.Y.Z
```

Each release also publishes `X.Y`, `latest`, and `sha-*` tags. Images are not published from branch
pushes or pull requests; CI only builds them to validate the Dockerfile. GHCR packages are private
by default — make them public in package settings if anonymous pulls are required.

## Single-host deployment

This is the supported production path for one server. It includes:

- PostgreSQL with a persistent volume.
- A one-shot migration service.
- The Next.js web image, non-root, with a health check.
- A scheduler that sends notification email every minute and runs maintenance at 03:00 UTC.
- Caddy for HTTPS and reverse proxying.
- Persistent local files under the `vectorize-files` volume.

Files:

- [`docker/compose.single-host.yml`](../../docker/compose.single-host.yml)
- [`docker/Caddyfile`](https://github.com/SAR-dev/Vectorize/blob/develop/docker/Caddyfile)
- [`docker/backup.sh`](https://github.com/SAR-dev/Vectorize/blob/develop/docker/backup.sh)

### 1. Create `.env`

Place this at the repository root. `DATABASE_URL` must point at the Compose `postgres` service.

```bash
DOMAIN=vectorize.example.com
VECTORIZE_IMAGE_PREFIX=ghcr.io/OWNER/REPO
VECTORIZE_VERSION=v0.0.2

POSTGRES_USER=app
POSTGRES_PASSWORD=replace-with-a-long-password
POSTGRES_DB=app
DATABASE_URL=postgres://app:replace-with-a-long-password@postgres:5432/app

APP_URL=https://vectorize.example.com
APP_SECRET=replace-with-32-random-bytes
MAIL_FROM="Vectorize <noreply@example.com>"
SMTP_URL=smtp://user:password@smtp.example.com:587
MAIL_DEV_LOG=false
INITIAL_ADMIN_EMAIL=admin@example.com

STORAGE_DRIVER=local
STORAGE_LOCAL_PATH=/data/files
MAX_UPLOAD_MB=25
INSTANCE_TIMEZONE=UTC
DEFAULT_LOCALE=en
```

`APP_SECRET` must be at least 32 random bytes. `MAIL_DEV_LOG=false` requires a working SMTP URL.

### 2. Start

```bash
docker compose --env-file .env -f docker/compose.single-host.yml up -d
docker compose --env-file .env -f docker/compose.single-host.yml ps
```

Open `https://$DOMAIN`. Caddy obtains and renews TLS certificates automatically when ports 80 and
443 are reachable.

### 3. Migrations

The `migrate` service runs once before web and scheduler. To migrate manually:

```bash
docker compose --env-file .env -f docker/compose.single-host.yml run --rm migrate
```

### 4. Scheduler

The `scheduler` service is the single background process for a single host:

- Coalesced notification email every 60 seconds.
- 03:00 UTC daily:
  - trash purge (30-day window)
  - active sprint snapshots
  - project rank rebalance
  - search reindex
  - orphan local-file cleanup

View logs:

```bash
docker compose --env-file .env -f docker/compose.single-host.yml logs -f scheduler
```

Health checks are built into the web and worker images. The web image checks `/api/healthz`; the
worker/scheduler image checks `/tmp/vectorize-worker-heartbeat`.

### 5. Backups

Run from the repository root:

```bash
./docker/backup.sh
```

Outputs to `backups/`:

```text
db-YYYYMMDDTHHMMSSZ.sql.gz
files-YYYYMMDDTHHMMSSZ.tgz
```

Restore PostgreSQL:

```bash
gunzip -c backups/db-YYYYMMDDTHHMMSSZ.sql.gz \
  | docker compose --env-file .env -f docker/compose.single-host.yml exec -T postgres \
      psql -U app -d app
```

Restore the files volume:

```bash
docker run --rm \
  -v vectorize-files:/data \
  -v "$PWD/backups":/backup \
  alpine:3.20 \
  sh -c 'cd /data && tar xzf /backup/files-YYYYMMDDTHHMMSSZ.tgz'
```

Stop web and scheduler while restoring the database, then start them again. Keep backups on
another machine or object store; a copy on the same host is not a backup.

## What is fixed for single-host deployments

- Local file storage is durable inside the `vectorize-files` volume.
- The scheduler removes the “worker is not running” gap.
- Maintenance is no longer a manual checklist.
- HTTPS and secure cookies work through Caddy.
- Web and worker health checks are part of the images.
- One documented backup command covers both PostgreSQL and uploaded files.
- The web image runs as non-root.

## Multi-replica limitations

This Compose file is **not** a horizontally scaled deployment. Do not run multiple web or scheduler
replicas without addressing the following.

1. **The files volume is node-local.**
   Two web containers on different hosts will not see each other’s uploads. A load balancer may send
   a download to a replica that does not have the file. For multiple web replicas, implement S3/R2
   storage or use a shared filesystem with correct locking and backups.

2. **The scheduler must be a singleton.**
   Two schedulers will duplicate trash purges, sprints snapshots, rank work, reindexes, and orphan
   cleanup. There is no distributed lock or leader election. Run exactly one scheduler process per
   database.

3. **SSE is per replica but backed by PostgreSQL.**
   Each web replica keeps a `LISTEN` connection and broadcasts to its own SSE clients. This works
   across replicas because `pg_notify` fans out through PostgreSQL, but every replica consumes a
   database connection and each browser holds a long-lived HTTP connection. Plan connection limits
   and proxy timeouts accordingly.

4. **Sessions do not require sticky sessions.**
   Sessions are stored in PostgreSQL, so any web replica can serve any request. Sticky sessions are
   not required for auth.

5. **Migrations are one-shot.**
   Run the `migrate` service once per release, not once per web replica. Never start multiple
   migration jobs against the same database.

6. **Backups must include the shared file store.**
   If files move to S3/R2, enable bucket versioning/retention and include it in the restore drill.
   The local `files-*.tgz` backup is only valid for the single-host volume.

7. **Health checks must be wired into the load balancer.**
   Use `/api/healthz` for web. Route traffic only to healthy replicas.

## Image limitations

- Images are currently `linux/amd64` only.
- The worker image is larger than the web image because it carries the TypeScript runtime.
- The local storage driver is the only implemented file backend; S3 configuration exists but the
  driver is not implemented.
- The worker/scheduler image runs as root. Hardening to a non-root runtime is a future improvement.
- Image signing, SBOMs, and vulnerability scanning are not yet part of the release workflow.

## Release

```bash
pnpm release patch
pnpm release minor --push
pnpm release 1.2.3 --push
```

`pnpm release` refuses to run on a dirty tree or outside `main` unless `--branch` is passed. Pushing
the tag triggers the GHCR release workflow.
