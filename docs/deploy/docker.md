# Docker images

The release workflow publishes two images from [`docker/Dockerfile`](../docker/Dockerfile) when a
`v*.*.*` tag is pushed:

```text
ghcr.io/<owner>/<repo>/web:vX.Y.Z
ghcr.io/<owner>/<repo>/worker:vX.Y.Z
```

The same release also publishes `X.Y`, `latest`, and `sha-*` tags. Images are not published from
branch pushes or pull requests; CI only builds them to validate the Dockerfile. GHCR packages are
private by default. Make them public in the package settings if anonymous pulls are required.

## Release

```bash
pnpm release patch          # 0.0.0 -> 0.0.1, local commit + tag
pnpm release minor --push   # commit, tag, push branch and tag
pnpm release 1.0.0 --push
```

`pnpm release` refuses to run on a dirty tree or outside `main` unless `--branch` is passed.
Pushing the tag is what triggers the image release.

## Compose example

```yaml
name: vectorize

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: change-me
      POSTGRES_DB: app
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      timeout: 5s
      retries: 10

  migrate:
    image: ghcr.io/OWNER/REPO/worker:vX.Y.Z
    command:
      [
        "./apps/worker/node_modules/.bin/tsx",
        "apps/worker/src/index.ts",
        "db:migrate",
      ]
    environment: &env
      DATABASE_URL: postgres://app:change-me@postgres:5432/app
      APP_URL: http://localhost:3000
      APP_SECRET: replace-with-32-random-bytes
      MAIL_FROM: "Vectorize <noreply@example.com>"
      SMTP_URL: smtp://mailpit:1025
      MAIL_DEV_LOG: "false"
      STORAGE_DRIVER: local
      STORAGE_LOCAL_PATH: /data/files
      INSTANCE_TIMEZONE: UTC
      DEFAULT_LOCALE: en
    depends_on:
      postgres:
        condition: service_healthy
    restart: "no"

  web:
    image: ghcr.io/OWNER/REPO/web:vX.Y.Z
    ports:
      - "3000:3000"
    environment: *env
    volumes:
      - files:/data/files
    depends_on:
      migrate:
        condition: service_completed_successfully

  worker:
    image: ghcr.io/OWNER/REPO/worker:vX.Y.Z
    environment: *env
    volumes:
      - files:/data/files
    depends_on:
      migrate:
        condition: service_completed_successfully
    restart: unless-stopped

  mailpit:
    image: axllent/mailpit:latest
    ports:
      - "1025:1025"
      - "8025:8025"

volumes:
  pgdata:
  files:
```

The web image runs the Next.js standalone server on port 3000 as the non-root `nextjs` user. The
worker image runs the polling worker by default; use the `migrate` service above for schema setup,
or run any CLI command with:

```bash
docker run --rm --env-file .env ghcr.io/OWNER/REPO/worker:vX.Y.Z \
  ./apps/worker/node_modules/.bin/tsx apps/worker/src/index.ts search:reindex
```

## Limitations

- The published images are `linux/amd64`.
- File storage is local to the mounted volume; an S3 driver is still a follow-up.
- The worker sends instant notification email. Digest email is cut-line.
- SMTP is required for production email; `MAIL_DEV_LOG=true` is for local demos only.
