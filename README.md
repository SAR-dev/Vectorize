# Vectorize

Calm, document-first issue tracking and knowledge base. The product is being built from the
reviewed plan in [`docs/plan/`](docs/plan/README.md), starting with the Week 0 tooling baseline and
Sprint 1 foundation.

## Status

Early implementation. The repository currently contains the plan, design contracts, monorepo
scaffold, environment validation, database schema, domain error/permission primitives, the web
shell, and the first health endpoint.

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

The web app runs at <http://localhost:3000>. Mailpit is at <http://localhost:8025>. The UI token
gallery is at <http://localhost:3000/dev/ui>.

## Commands

| Command            | Purpose                                                   |
| ------------------ | --------------------------------------------------------- |
| `pnpm dev`         | Run web and worker in watch mode                          |
| `pnpm build`       | Build all packages and apps                               |
| `pnpm typecheck`   | Type-check every workspace                                |
| `pnpm test`        | Run workspace tests                                       |
| `pnpm lint`        | Run Biome checks                                          |
| `pnpm boundaries`  | Enforce package dependency rules                          |
| `pnpm db:generate` | Generate a forward-only migration from the Drizzle schema |
| `pnpm db:migrate`  | Apply migrations                                          |
| `pnpm db:seed`     | Seed the first admin and demo data                        |

## Layout

```
apps/web        Next.js UI + API routes
apps/worker     CLI and background worker entry point
packages/config Zod-validated environment configuration
packages/core   Domain logic: errors, permissions, auth tokens, transactions
packages/db     Drizzle schema, client, migrations, seed
packages/ui     Shared tokens and UI primitives
docs/plan       The reviewed product, architecture, design, and delivery plan
docs/design     Token source and browsable page mockups
```

## Plan

Start at the [plan index](docs/plan/README.md). The stable Part I is
[`docs/plan/00-foundations.md`](docs/plan/00-foundations.md). UI contracts live in
[`docs/plan/08-design-system.md`](docs/plan/08-design-system.md),
[`docs/plan/08a-ui-layouts.md`](docs/plan/08a-ui-layouts.md), and
[`docs/design/mockups.html`](docs/design/mockups.html).
