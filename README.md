# Vectorize

Calm, document-first issue tracking and knowledge base. See
[`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md) for the remaining delivery phases.

## Status

Sprints 1 through 7 and Sprint 9 are complete. The app has four issue views (list, board, backlog,
timeline/Gantt), spaces with page trees, passwordless sign-in, English/Japanese catalogs, the token
gallery, search, notifications, invite-only onboarding, TOTP two-factor authentication, and the Confluence Cloud importer
(discovery/mapping, dry run, version history, comments, attachments, labels → page tags, placeholder
merge, and CSV/JSON run reports). Sprint 8 is the post-v1 Jira importer; Sprints 10–11 (hardening,
pilot, and v1 release) remain and are tracked in [`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

## Prerequisites

- Node.js 22 LTS
- pnpm 10
- Docker with Compose (for PostgreSQL and Mailpit)

## Quick start

```bash
pnpm install
cp .env.example .env
docker compose -f docker/compose.dev.yml up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

See [`docs/env.md`](docs/env.md) for every environment variable, required values, and production
examples. `pnpm app:url <url>` updates `APP_URL` in `.env` without editing it by hand.

The web app runs at <http://localhost:3000>. Mailpit is at <http://localhost:8025>. The UI token
gallery is at <http://localhost:3000/dev/ui>.

`MAIL_DEV_LOG=true` prints sign-in links and codes to the terminal. Set it to `false` to deliver
through Mailpit instead; the E2E suite uses the Mailpit path.

## Commands

| Command                       | Purpose                                                                 |
| ----------------------------- | ----------------------------------------------------------------------- |
| `pnpm dev`                    | Run web and worker in watch mode                                        |
| `pnpm build`                  | Build all packages and apps                                             |
| `pnpm typecheck`              | Type-check every workspace                                              |
| `pnpm test`                   | Run unit and disposable-Postgres integration tests                      |
| `pnpm test:e2e`               | Run the Playwright browser flows                                        |
| `pnpm lint`                   | Run Biome checks                                                        |
| `pnpm boundaries`             | Enforce package dependency rules                                        |
| `pnpm db:generate`            | Generate a forward-only migration from the Drizzle schema               |
| `pnpm db:migrate`             | Apply migrations                                                        |
| `pnpm db:seed`                | Seed the first admin, demo project/space, and search index              |
| `pnpm db:reset`               | Drop/recreate the schema, migrate, optionally `--seed`                  |
| `pnpm screenshots`            | Capture the main pages using the seeded demo data                       |
| `pnpm screenshots:seed`       | Seed/reindex, then capture the main pages                               |
| `pnpm screenshots:responsive` | Capture desktop + mobile screenshots into `screenshots/responsive/`     |
| `pnpm screenshots:dark`       | Capture the same pages in dark mode into `screenshots/responsive-dark/` |
| `pnpm design:audit`           | Check token contrast in light/dark and scan for raw colors              |
| `pnpm app:url <url>`          | Set `APP_URL` in `.env` for links, emails, and metadata                 |

The integration tests start their own PostgreSQL container, so Docker must be running. For the
Playwright suite install the browser once with `pnpm exec playwright install chromium`; the suite
starts its own Next.js server on port 3100 and expects the Compose Mailpit service on port 8025.

`pnpm screenshots` writes full-page PNGs to `screenshots/` (gitignored). It seeds the demo data,
starts the web app on port 3000 when needed, signs in as `INITIAL_ADMIN_EMAIL`, and captures the
landing, home, projects, issue list/detail, board, backlog, spaces, Japanese page, search,
notifications, profile, design-system, and mobile list pages. Set `SCREENSHOT_BASE_URL` to use a running app,
`SCREENSHOT_THEME=dark` for a dark capture, or `SCREENSHOT_SKIP_SEED=1` to skip seeding.

Search maintenance commands:

```bash
pnpm --filter @app/worker cli search:reindex --batch 1000
pnpm --filter @app/worker cli files:orphans --hours 24
```

## Releases and Docker

`pnpm release` creates a SemVer commit and annotated tag. It refuses to run on a dirty tree or
outside `main` by default:

```bash
pnpm release patch                 # 0.0.0 -> 0.0.1
pnpm release minor                 # 0.0.0 -> 0.1.0
pnpm release 1.2.3 --push          # commit, tag, push branch + tag
pnpm release patch --dry-run       # show the plan only
```

Pushing a tag matching `v*.*.*` triggers
[`.github/workflows/docker-release.yml`](.github/workflows/docker-release.yml), which publishes:

```text
ghcr.io/<owner>/<repo>/web:vX.Y.Z
ghcr.io/<owner>/<repo>/worker:vX.Y.Z
```

The release workflow also publishes `X.Y`, `latest`, and `sha-*` tags for the same images. Pull the
images with the repository's package permissions; make the GHCR packages public if you want
anonymous pulls. The images are built from [`docker/Dockerfile`](docker/Dockerfile) and are not
published from branch pushes or pull requests. See
[`docs/deploy/docker.md`](docs/deploy/docker.md) for the single-host production Compose stack
(TLS, scheduler, health checks, backups) and the multi-replica limitations.

## Layout

```
apps/web        Next.js UI + API routes
apps/worker     CLI and background worker entry point
packages/config Zod-validated environment configuration
packages/core   Domain logic: errors, permissions, auth tokens, transactions
packages/db     Drizzle schema, client, migrations, seed
packages/editor Tiptap schema and pure content conversions
packages/importers Atlassian client and Confluence Cloud importer
packages/storage Local file storage and storage-key helpers
packages/ui     Shared tokens and UI primitives
IMPLEMENTATION_PLAN.md Remaining delivery phases and post-v1 work
docs            Architecture, feature, page, deploy, and retro docs
```

## Delivery plan

Remaining phases (Sprints 10–11: hardening, pilot, and v1.0 release) and the post-v1 backlog are in
[`IMPLEMENTATION_PLAN.md`](IMPLEMENTATION_PLAN.md).

Current implementation docs: [architecture](docs/architecture.md), [features](docs/features.md),
[pages](docs/pages.md), the [release guide](docs/release.md),
[current limitations](docs/limitations.md), and the [Jira-baseline future backlog](docs/future-features.md).
The UI contract is in [docs/ui-guide.md](docs/ui-guide.md); tokens live in
[`packages/ui/src/tokens.css`](packages/ui/src/tokens.css) and the live gallery is `/dev/ui`.

Browse the docs with VitePress:

```bash
pnpm docs:dev
pnpm docs:build
pnpm docs:preview
```

Contributor setup and review rules are in [CONTRIBUTING.md](CONTRIBUTING.md).
