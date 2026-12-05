# Contributing to Vectorize

Thanks for helping. Vectorize is a calm, document-first issue tracker and knowledge base. Keep
changes small, tested, and consistent with the existing docs.

## Before you start

- Read [`docs/features.md`](docs/features.md) for shipped behavior,
  [`docs/deferred.md`](docs/deferred.md) for explicitly deferred work, and
  [`docs/jira-parity/README.md`](docs/jira-parity/README.md) for the Jira parity program status.
- Read [`docs/architecture.md`](docs/architecture.md) for package boundaries.
- Read [`docs/ui-guide.md`](docs/ui-guide.md) before changing UI behavior.
- Use Node 22 and pnpm 10. The repository declares both in `package.json`.

## Setup

```bash
pnpm install
cp .env.example .env
docker compose -f docker/compose.dev.yml up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Local services:

- Web: <http://localhost:3000>
- Mailpit: <http://localhost:8025>
- Token gallery: <http://localhost:3000/dev/ui>
- Docs: `pnpm docs:dev` (VitePress)

## Delivery gates

Every change is expected to be a small, complete vertical slice. Write acceptance criteria before
implementation when the work is security-, IME-, permission-, or importer-related. Each sprint/phase
gate ends with a demo, retro, authorization/security review, CI green, and `graphify update .`.

**Never cut:** permissions tests, importer idempotency, backup/restore, security review.

Prefer cutting scope over cutting quality. If a schedule slips, cut a feature before cutting tests,
migration safety, or authorization coverage.

## Rules of the codebase

- TypeScript strict mode. Avoid `any`; isolate and justify it if unavoidable.
- `packages/core` contains domain rules and must not import Next.js, React, or tRPC.
- `packages/db` owns Drizzle schema, migrations, client, and seed.
- `packages/editor` contains pure ProseMirror/Tiptap conversions; no database access.
- `packages/importers` may import `core`, `db`, `editor`, and `storage`.
- `apps/web` and `apps/worker` contain orchestration, not business rules.
- Errors use `AppError` with a stable code and optional `reason`.
- Missing authorization is `NOT_FOUND`, never `FORBIDDEN`.
- Mutations run in one database transaction with their events and notifications.
- Store timestamps in UTC and render in the user's timezone.
- Soft-delete issues and pages; permanent deletion is admin-only.
- Generate time-ordered UUIDv7 IDs in the application.
- Use the design tokens in `packages/ui/src/tokens.css`; do not invent colors, spacing, radii,
  shadows, or z-index values.

## Branches and commits

The repository keeps two long-lived branches:

- `main` — production and release tags.
- `develop` — integration.

Create short-lived feature branches from `develop` when working with others. Keep `main` and
`develop` synced after releases.

Commits are single-line Conventional Commits:

```text
feat: add page diff view
fix: hide deleted comment bodies
chore: update vitepress
docs: document the jira importer
test: cover japanese file names
refactor: extract storage keys
```

No body, no trailers, no co-author lines.

## Checks

Run the checks for the package you touched, then the full gate:

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm boundaries
pnpm build
pnpm test:e2e
pnpm docs:build
```

Before reporting completion:

- Add an authorization test for every new procedure.
- Test Japanese content when touching the editor, search, email, or file names.
- Run the design-system review for UI changes.
- Update the affected doc or design artifact when behavior or scope changes.
- Do not edit a merged migration. Add a forward-only migration instead.

## Migrations

- Migrations are forward-only.
- Never edit a migration that has been merged.
- Generate with `pnpm db:generate`, review the SQL, then apply with `pnpm db:migrate`.
- Call out table locks, unique-index preflights, and backfills in the release notes.

## Security

- Never commit `.env`, credentials, tokens, or real customer data.
- Keep server secrets out of client bundles and logs.
- Production must not use `MAIL_DEV_LOG` unless the explicit temporary
  `ALLOW_INSECURE_MAIL_LOG=true` demo fallback is set.
- Add an authorization test for every new read or write path.
- Report vulnerabilities privately to the maintainers; do not open a public issue with exploit
  details.

## Documentation

- Update the relevant doc when behavior or scope changes.
- Keep English and Japanese message catalogs in sync.
- Add or update screenshots for visible UI changes.
- Use `pnpm docs:dev` to preview the documentation site.
- Keep `docs/limitations.md` honest.

## Pull request checklist

- [ ] The change is scoped and linked to a plan section or issue.
- [ ] Tests cover the new behavior, including authorization and Japanese text where relevant.
- [ ] `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm boundaries`, `pnpm build` pass.
- [ ] E2E tests pass for affected flows.
- [ ] `pnpm docs:build` passes when docs changed.
- [ ] Migrations are forward-only and reviewed.
- [ ] No secrets or customer data are included.
- [ ] UI changes pass the design-system review.
- [ ] The plan, docs, or release notes are updated.

## Questions

Open a discussion or issue in the repository. For security reports, contact the maintainers
privately instead of filing a public issue.
