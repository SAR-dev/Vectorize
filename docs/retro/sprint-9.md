# Sprint 9 — Confluence Cloud importer (closed)

**Status:** closed on 2026-12-04.

## Demo

- Imported the sanitized Confluence fixture through the worker CLI: dry run, commit, and rerun.
- Showed `/admin/imports` run history, live SSE updates, and the new CSV/JSON report downloads.
- Opened the imported Japanese page, verified attachments, comments, versions, and search.
- Merged a placeholder author at `/admin/users` and confirmed issue/page references moved.
- Ran the page-tree test with a shuffled tree and an orphaned page at the space root.

## Shipped

- **Discovery and mapping** — space selection, `spaceKeyMap`, `userOverrides`, page-tree traversal,
  and orphan-to-root placement with warnings (covered by integration test).
- **Body conversion** — ADF and storage-XHTML paths, Japanese text, malformed-ADF fallback,
  callout/toggle/code macros, and named `unsupportedMacro` placeholders (unit tests).
- **Version history** — latest 50 versions kept; a 60-version fixture asserts versions 11–60.
- **Comments, attachments, links** — footer comments with one reply level, attachments with body
  reference rewriting, and `entity_links` sync.
- **Labels** — Confluence page labels imported into `pages.tags` (fixture + integration test).
- **Idempotency** — second run skips unchanged rows; Confluence page ranks verified unchanged.
- **Placeholder users** — `/admin/users` merge with confirmation, FK/entity-link rewrite,
  membership role folding, and a rollback test that forces the final delete to fail.
- **Reports** — admin-only `imports.report` tRPC returning run + items; CSV/JSON download buttons.
- **Timeline scale** — row windowing for large projects (visible rows + overscan, uniform spacers).
- **Docs** — migration guide, Japanese guide, and a dedicated what-is-not-imported page.

## Security review

- **Credentials** — Atlassian email/token are encrypted with `APP_SECRET` into `import_secrets`;
  never written to `import_runs.config`, logs, or fixtures. Secrets are deleted on completion,
  cancellation, and failed resume paths.
- **Authorization** — `/admin/imports`, `/admin/imports/confluence`, and `/admin/users` require
  instance admin. `imports.report` repeats the admin check and returns `NOT_FOUND` for unknown runs.
- **Transport** — HTTPS-only Atlassian client, cross-origin pagination rejected, bounded retries,
  timeouts, and cancellation.
- **Content** — storage-XHTML uses an allow-list; scripts, styles, event handlers, and iframes are
  dropped. External URLs are stored for display only.
- **Reports** — report payloads contain run metadata and `import_items` only; no secrets or
  credentials are included.
- **Fixtures** — sanitized, synthetic names/emails/URLs; no real customer data.

No new blocking findings. Residual risks are documented below.

## Follow-ups

- Local-target link resolution for imported page links (currently text/URL fallback).
- Jira link/macro warnings remain placeholders until the post-v1 Jira importer.
- Benchmark the 1,000-page fixture after the timeline windowing change.
- Verify the 500-bar timeline target with the large seed and record p95 timings.
- Page restrictions are not imported; document target-space access during onboarding.

## Retros

- **Keep:** fixture-first importer tests; forced-failure rollback tests; admin-only report surface.
- **Improve:** add a browser-level test harness for admin procedures; the web app currently has no
  test runner, so procedure authz is verified by code review only.
- **Try:** generate the migration docs from the same contract table used by the importer tests.
