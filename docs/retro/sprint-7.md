# Sprint 7 — timeline and importer foundation (closed)

**Status:** closed on 2026-12-03. The Gantt/timeline work was completed in the preceding UI
redesign; this sprint added the reusable importer foundation.

## Shipped

- Multi-stage timeline/Gantt view and the full issue page from the UI redesign.
- `packages/importers`:
  - HTTPS-only Atlassian client with Basic auth.
  - Confluence `/wiki/api/v2` space/page pagination.
  - Page body retrieval by storage or ADF format.
  - Zod-validated responses.
  - 429/5xx retries with `Retry-After`, exponential backoff, and jitter.
  - Request timeout and cancellation.
  - Bounded concurrency with order preservation.
  - Cross-origin pagination rejection so credentials cannot leak.
- `adfToDoc` / `adfPlainText` in `packages/editor`:
  - Headings, paragraphs, marks, links, mentions, lists, task lists, tables, code blocks, rules,
    media, callouts, toggles, and decision lists.
  - Unknown nodes become named macro placeholders.
  - Japanese fixture tests.
- Import persistence:
  - `import_runs`, `import_items`, `import_secrets`.
  - Idempotent per-run item upsert.
  - AES-256-GCM credential encryption.
- Worker CLI:
  - `import:confluence --config <file> --dry-run`.
  - `--fixture <dir>` for offline/sanitized discovery.
  - Run state, encrypted credential lifecycle, and report stats.
  - `scheduler` and Docker health-checks carried over from the deployment hardening.
- Fixture and idempotency foundation:
  - Sanitized Confluence fixture under `packages/importers/fixtures/confluence/`.
  - Double-run integration test asserts identical reports and zero domain writes.
  - `importer-fixture` and `importer-idempotency` skills added to both skill trees.
- Admin imports page:
  - Instance-admin-only run history.
  - Status, dry-run flag, discovered spaces, page counts, warnings, and errors.
  - Live refresh on `import` SSE events.
- Import progress events published through PostgreSQL `pg_notify`; `/api/events` forwards them only
  to instance admins.

## Evidence

- ADF/editor tests: 9.
- Importers tests: 10, including the disposable-Postgres double-run harness.
- Core tests: 125.
- Full Playwright suite: 13 passed.
- Docker worker image builds with the importer package.
- CI green on `develop`.

## Deliberately deferred to Sprint 9

- Confluence commit import (spaces, pages, versions, comments, attachments).
- Mapping and user-override UI.
- Resume/cancellation checkpoints during a real commit run.
- Placeholder-user merge.
- Per-space progress events inside a long commit (the dry-run emits start/complete events).
- Large-fixture performance run.

## Security notes

- Credentials are encrypted with AES-256-GCM and deleted after a dry run.
- The client never logs tokens or response bodies; it enforces HTTPS and same-origin pagination.
- Import SSE events are admin-only; project SSE remains permission-filtered.
- Fixtures are synthetic and the secret scan stays green.
- A real Confluence tenant is not contacted by tests.
