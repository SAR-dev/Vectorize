# Architecture

This document describes the implemented system. Shipped behavior is documented in [`features.md`](features.md); the remaining delivery work is in
the repository-root [`IMPLEMENTATION_PLAN.md`](https://github.com/SAR-dev/Vectorize/blob/develop/IMPLEMENTATION_PLAN.md).

## Runtime shape

Vectorize is a self-hosted issue tracker and wiki for small teams. It runs as two applications over
one PostgreSQL database:

```text
Browser
  │  HTTPS, session cookie
  ▼
Next.js web app (apps/web)
  ├─ App Router pages and the app shell
  ├─ tRPC API at /api/trpc
  ├─ REST routes for files, SSE, health, and space export
  ├─ PostgreSQL via Drizzle
  └─ SMTP / local file storage
        │
        ▼
PostgreSQL
  ├─ Domain tables, search vectors, sessions, rate limits
  └─ LISTEN/NOTIFY channel for SSE

Worker (apps/worker)
  ├─ Polling notification-email loop
  ├─ CLI maintenance commands
  └─ Import/export/cleanup tasks
```

The web app is deployed on Vercel; Neon hosts PostgreSQL. The worker is currently a separate host
that is not part of the Vercel deployment. Local development uses Docker Compose for PostgreSQL and
Mailpit.

## Repository layout

```text
apps/web                 Next.js App Router UI, tRPC, REST, SSE
apps/worker              polling worker, scheduler, and the `app <command>` CLI
packages/core            Domain rules, authz, services, search, transactions
packages/db              Drizzle schema, client, migrations, seed
packages/config          Zod environment validation
packages/ui              Tokens and shared primitives
packages/editor          Tiptap/ProseMirror schema and pure text conversions
packages/importers       Atlassian HTTP client, pagination, retries, bounded concurrency
packages/storage         Local/S3 storage abstraction and safe storage keys
docs                     Architecture, features, pages, deploy, and retro docs
```

Dependency rules are enforced by `pnpm boundaries`:

- `core` may import `db`, pure `editor` functions, and `config`.
- `core` never imports Next.js, React, or tRPC.
- `db` never imports `core`.
- `editor` never imports `db`.
- `web` and `worker` contain orchestration, not business rules.

## Request flow

1. A page or client component calls `trpc.<router>.<procedure>` or a REST route.
2. `apps/web/src/server/context.ts` resolves the session cookie and attaches the authenticated user.
3. tRPC procedures validate input with Zod, then call a `packages/core` service.
4. The service checks access through `resolveProjectContext` / `resolveSpaceContext` and `can()`.
   A caller without an effective role receives `NOT_FOUND`, never a private-resource existence leak.
5. Writes run in one database transaction with their issue events, notifications, entity links, and
   `pg_notify` event.
6. The database is the source of truth; the UI re-reads through tRPC or server components after a
   mutation.

### Error and transaction conventions

- `AppError` carries a stable code (`BAD_REQUEST`, `NOT_FOUND`, `FORBIDDEN`, `CONFLICT`,
  `RATE_LIMITED`, `INTERNAL`) and an optional `reason`.
- Mutations use a transaction. A rolled-back transaction leaves no event, notification, or link.
- Optimistic concurrency uses `version` on issues, pages, and comments.
- Timestamps are `timestamptz` in UTC. Dates without time (`start_date`, `due_date`) stay `date`.
- IDs are UUIDv7 generated in the application.
- Issues, pages, comments, and attachments are soft-deleted; permanent deletion is admin-only.

## Authentication and sessions

- Passwordless sign-in: a one-time token and a six-digit code are issued per request.
- A GET on the verify URL never consumes the token; only the POST confirmation does, so mail
  scanners cannot burn links.
- Tokens are stored hashed, expire quickly, and lock after repeated wrong codes.
- Sessions use the `__Host-sid` cookie (Secure, HttpOnly, SameSite=Lax, no Domain) and are stored
  hashed in `sessions`.
- `auth.me` returns the public user and session id; sign-out revokes the current session, and
  “sign out everywhere” revokes all sessions for the user.

## Authorization

The same role model applies to projects and spaces:

| Role | Can do |
|---|---|
| Viewer | View the resource, issues, pages, and search results |
| Editor | Viewer + create/edit issues/pages, comment, upload, move page/issue tree, soft delete, restore versions |
| Admin | Editor + workflow, labels, members, default access, archive, permanent delete, restore from trash |
| Instance admin | Admin everywhere, including private resources |

Effective role is the higher of explicit membership and the resource default role
(`default_role` null means private). Archived resources are read-only; admins can restore them.
The last project/space admin cannot be demoted or removed by another project admin.

## Domain model

| Area | Tables |
|---|---|
| Identity | `users`, `sessions`, `login_tokens`, `memberships`, `settings`, `rate_limits` |
| Projects | `projects`, `statuses`, `transitions`, `sprints`, `sprint_daily_stats`, `labels`, `issue_labels` |
| Issues | `issues`, `issue_events`, `issue_links`, `issue_key_aliases`, `saved_filters` |
| Spaces | `spaces`, `pages`, `page_versions` |
| Shared content | `comments`, `attachments`, `entity_links`, `watchers`, `notifications` |
| Operations | `import_runs`, `import_items`, `import_secrets` |

Key rules:

- Issue keys are `PROJECTKEY-number`; numbers are allocated by an atomic project counter.
- Issue hierarchy is epic → story/task/bug → subtask, maximum depth three.
- Ranks are fixed-width base62 strings. Issues use one project-wide rank; pages use sibling-group
  ranks. `ranks:rebalance` repairs a project.
- `body_text` is recomputed from the editor document on every write.
- `entity_links` stores mention, issue-reference, and page-link targets extracted from content.

## Search

Search is application-tokenized because PostgreSQL's `simple` configuration cannot split Japanese
into useful terms.

1. `tokenizeForSearch` normalizes NFKC, lowercases, splits CJK and non-CJK runs, emits overlapping
   CJK bigrams, keeps one-character CJK tokens, and preserves identifiers such as `PROJ-123`.
2. The tokenized title/body are stored in `search_title` / `search_body`.
3. A generated `tsvector` combines title weight A and body weight B.
4. Query terms become `to_tsquery` phrases (`<->`) for CJK and prefix terms (`:*`) for trailing
   Latin text.
5. The search service ranks with `ts_rank_cd`, adds exact issue-key/title boosts and a gentle recency
   boost, and joins project/space permissions before returning any row.
6. Candidate rows are capped to the 5,000 most recently updated matches before ranking to keep
   pathological repeated terms inside the latency budget.
7. Snippets are built in the application from original `body_text` and highlighted in the UI.
8. `search:reindex` rebuilds every search column and is idempotent.

## Imports

The Confluence Cloud importer ships in v1:

- `packages/importers` provides the HTTPS-only Atlassian client, Basic auth, bounded concurrency,
  retries with `Retry-After`, cancellation, timeouts, Zod-validated responses, and cursor pagination.
- Spaces, page trees, versions (latest 50), comments, attachments, page labels (`pages.tags`),
  archived pages, and placeholder users are imported idempotently.
- Admins see run history and progress at `/admin/imports`, can cancel runs, and can download each
  run as CSV or JSON. Commit remains CLI-first.
- `packages/editor` exports `adfToDoc`, `adfPlainText`, and `storageToDoc` for Confluence content.
  ADF nodes and storage XHTML use an allow-list; unknown nodes become named macro placeholders,
  never raw HTML.
- `import_runs`, `import_items`, and `import_secrets` store run state, per-item outcomes, and
  AES-256-GCM credentials.
- The worker CLI supports Confluence dry-run discovery against a tenant or a sanitized fixture:
  `import:confluence --config <file> [--fixture <dir>] --dry-run`.
- `/admin/imports` lists import runs and refreshes on `import` SSE events; only instance admins
  receive those events.
- `packages/importers/fixtures/confluence/` is the double-run harness fixture; the integration
  test asserts zero domain writes and identical reports across two runs.
- The Confluence CLI can also commit spaces, page trees, page comments, capped page-version history,
  and attachments from a fixture or tenant, with external-ID idempotency and per-item outcomes.
  Authors become placeholder users, image/file references are rewritten to imported attachment IDs,
  and space/user mappings are supported. The admin mapping builder generates the non-secret CLI
  config; runs can be cancelled and resumed.

## Realtime

Issue and issue-comment mutations call `publishProjectEvent`, which uses PostgreSQL `pg_notify`.
`/api/events` holds an SSE connection and forwards project-scoped events. Page mutations currently
refresh server components rather than publishing a project event. The browser reconnects
automatically. Vercel function duration and connection limits make this a best-effort realtime
channel at scale; a dedicated broker is a later infrastructure change.

## Files

- Uploads are multipart to `/api/files/upload`, capped by `MAX_UPLOAD_MB`.
- The server sniffs the content type from bytes and stores a random `yyyy/mm/<uuidv7>` key.
- `/api/files/[id]` re-checks parent issue/page access on every request, supports range requests,
  and sends private cache headers, `nosniff`, and CSP sandbox.
- Images, PDF, and video render inline; SVG, HTML, and everything else download as attachments.
- File names use UTF-8 `filename*=UTF-8''...`.
- The local driver is implemented today. S3 environment fields exist, but the S3 driver is still a
  production follow-up.
- `files:orphans` removes local files with no attachment row older than the cutoff.

## Background jobs

`apps/worker` exposes:

```bash
pnpm --filter @app/worker cli db:migrate
pnpm --filter @app/worker cli admin:create --email <email>
pnpm --filter @app/worker cli ranks:rebalance [--project KEY]
pnpm --filter @app/worker cli sprints:snapshot
pnpm --filter @app/worker cli search:reindex [--batch 1000]
pnpm --filter @app/worker cli files:orphans [--hours 24]
pnpm --filter @app/worker cli trash:purge [--days 30]
pnpm --filter @app/worker worker
```

The worker sends coalesced notification email on a 60-second polling loop. The `scheduler` command
runs the same email loop plus daily maintenance at 03:00 UTC. Page and issue notifications follow
the user's notification preferences; failed sends stay pending and retry on the next tick.

## UI architecture

- `apps/web/src/components/app-shell.tsx` owns navigation, sidebar, mobile drawer, command palette,
  theme toggle, and notification bell.
- The shell is keyboard-first: `⌘/Ctrl+K` opens the palette, `g` shortcuts navigate, and focus rings
  are token-driven.
- `packages/ui` contains tokens and primitives; page-specific layout lives in `apps/web` and
  `apps/web/src/app/globals.css`.
- Themes are `light`, `dark`, and `system`; the preference is stored in localStorage and applied
  before paint by `public/theme.js`.
- English and Japanese catalogs live in `apps/web/messages/`.
- `/dev/ui` is the live token and primitive gallery.

## Deployment

- Production branch: `main`; previews: `develop`.
- Web: Vercel, root `apps/web`, Node 22, `pnpm build`.
- Database: Neon PostgreSQL; migrations are forward-only.
- Storage: currently local `/tmp` on Vercel, which is ephemeral.
- Email: Mailpit locally; production currently logs mail until a real SMTP URL is configured.
- See [`docs/deploy/vercel.md`](deploy/vercel.md) for the Vercel deploy recipe and owner actions.
- Tagged releases publish `web` and `worker` images to GHCR; see
  [`docs/deploy/docker.md`](deploy/docker.md).

## Quality gates

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm boundaries
pnpm build
pnpm test:e2e
pnpm licenses
```

Integration tests start disposable PostgreSQL containers. Playwright starts the web app, uses
Mailpit for magic links, and covers authentication, projects, issues, board SSE, pages, search,
trash, comments, attachments, versions, settings, and accessibility smoke checks. Screenshot
capture is documented in [`docs/pages.md`](pages.md).
