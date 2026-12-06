# Release guide

This is the end-to-end release procedure for Vectorize. The release script creates a SemVer commit
and annotated tag; the tag publishes Docker images; `main` deploys the web app to Vercel.

## Prerequisites

- Clean working tree.
- `main` synced with `develop`.
- GitHub CLI authenticated for checking workflows (optional).
- Vercel CLI authenticated for deployment checks (optional).
- Production database credentials available for migrations and reindex.
- Real SMTP and durable file storage configured for a production release.

## 1. Verify the branch

```bash
git checkout develop
git pull --ff-only
git status --short
git checkout main
git merge --ff-only develop
git push origin main
```

Both `main` and `develop` must point at the same commit before tagging.

## 2. Run the full gate

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm lint
pnpm boundaries
pnpm build
pnpm run licenses
pnpm test:e2e
```

CI runs the same checks plus Docker builds and the secret scan. Do not tag if any check is red.

## 3. Review the release scope

- Check `docs/features.md`, `docs/deferred.md`, and `docs/retro/` for delivery status.
- Confirm no "never cut" item is outstanding.
- Review `docs/limitations.md` for known constraints.
- Confirm migrations are forward-only and already merged.
- Confirm production environment variables are current.

## 4. Cut the release

```bash
pnpm release patch          # local commit + tag
pnpm release minor          # local commit + tag
pnpm release 1.2.3 --push   # commit, tag, push
pnpm release patch --push
```

The script:

1. Refuses a dirty tree.
2. Requires `main` unless `--branch` is supplied.
3. Updates the root `package.json` version.
4. Creates `chore(release): vX.Y.Z`.
5. Creates annotated tag `vX.Y.Z`.
6. With `--push`, pushes `main` and the tag.

Use `--dry-run` to preview.

## 5. Watch the release workflow

Pushing a `vX.Y.Z` tag triggers `.github/workflows/docker-release.yml`, which publishes:

```text
ghcr.io/<owner>/<repo>/web:vX.Y.Z
ghcr.io/<owner>/<repo>/worker:vX.Y.Z
```

It also tags `X.Y`, `latest`, and `sha-*`.

Check:

```bash
gh run list --limit 10
gh run watch <run-id> --exit-status
gh api "/users/<owner>/packages/container/<repo>%2Fweb/versions" \
  --jq '.[0].metadata.container.tags'
```

## 6. Apply production migrations

Apply migrations to Neon before or immediately after the web deploy, but before announcing the
release. Migration 0005 adds hot-path indexes and constraints; on a large production table schedule
a maintenance window, and preflight duplicate external IDs before applying it.

```bash
set -a
. ./.env.production.local
set +a
pnpm --filter @app/worker cli db:migrate
pnpm --filter @app/worker cli search:reindex
```

Confirm the migration version and reindex counts. Never edit a merged migration.

## 7. Verify Vercel deployment

`main` is production in Vercel; `develop` creates previews.

```bash
vercel ls vectorize --yes
curl -sS -o /dev/null -w '%{http_code}\n' https://vectorize-blond.vercel.app/api/healthz
curl -sS -o /dev/null -w '%{http_code}\n' https://vectorize-blond.vercel.app/login
curl -sS -o /dev/null -w '%{http_code}\n' 'https://vectorize-blond.vercel.app/search?q=%E8%A8%AD%E8%A8%88'
```

Expected:

- `/api/healthz` → `200`
- `/login` → `200`
- `/search` without a session → redirect/login or `200`, never `500`

For a manual deploy:

```bash
vercel pull --yes --environment production
vercel build --prod --yes
vercel deploy --prebuilt --prod --yes
```

## 8. Post-release smoke test

1. Sign in with a real account or the configured admin.
2. Open Home, Projects, an issue list, board, backlog, and timeline.
3. Open a space and a page with Japanese content.
4. Search for Japanese and English terms.
5. Open the command palette and jump to an issue.
6. Upload and download an attachment.
7. Check the notification inbox and preferences.
8. Open `/admin/imports` and `/admin/users` as an admin.
9. Check the light theme on desktop and mobile.
10. If Confluence import is in scope, run a dry run first, then a commit and a rerun.

## 9. Demo screenshots

```bash
pnpm screenshots:seed
```

or, if data already exists:

```bash
pnpm screenshots
```

Screenshots are written to `screenshots/` (gitignored). The script signs in through Mailpit and
captures the landing, home, project views, issue detail, spaces, Japanese page, search,
notifications, profile, design system, admin imports, admin users, mapping, and mobile list pages.

## 10. Single-host Docker release

```bash
VECTORIZE_VERSION=vX.Y.Z docker compose \
  --env-file .env \
  -f docker/compose.single-host.yml \
  pull

VECTORIZE_VERSION=vX.Y.Z docker compose \
  --env-file .env \
  -f docker/compose.single-host.yml \
  up -d
```

Back up first:

```bash
./docker/backup.sh
```

Check `web`, `scheduler`, and `caddy` health, then follow the post-release smoke test.

## 11. Rollback

- Vercel: promote the previous ready deployment in the dashboard or redeploy the previous commit.
- Docker: change `VECTORIZE_VERSION` to the previous tag and `docker compose up -d`.
- Database: restore from the pre-release backup. Migrations are forward-only; do not manually
  reverse them.
- Stop the scheduler while restoring to avoid duplicate jobs.

## 12. Record the release

Update:

- `docs/deploy/vercel.md` with the verified deployment URL and commit.
- `docs/audit/2026-12-03-codebase-audit.md` if the release closes audit items.
- The sprint retro with any release issue.
- `GRAPH_REPORT.md` after `graphify update .` and clustering at sprint end.

## Release checklist

- [ ] Clean `main` synced with `develop`
- [ ] Full CI green
- [ ] License check and secret scan green
- [ ] Docker images build for web and worker
- [ ] Migrations reviewed and applied
- [ ] Search reindex complete
- [ ] Vercel production healthy
- [ ] Post-release smoke test complete
- [ ] Backup verified
- [ ] Release notes and docs updated
