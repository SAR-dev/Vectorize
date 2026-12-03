# Codebase audit — 2026-12-03

Status: fixes applied, final verification pending the remaining code-quality report

## Scope

- Whole repository, with emphasis on `apps/web`, `apps/worker`, `packages/core`, `packages/db`,
  `packages/editor`, `packages/importers`, `packages/storage`, and `packages/ui`.
- UI behavior and design-system compliance.
- Database schema, indexes, constraints, migrations, and query patterns.
- Runtime, security, and operational limitations.
- Release and screenshot tooling.

## Progress

- [x] Audit workspace created
- [ ] Code quality/architecture audit (subagent running)
- [x] UI/design audit
- [x] Database/query audit
- [x] Implement critical fixes
- [x] Release documentation (`docs/release.md`)
- [x] Screenshot/demo data verification (`pnpm screenshots:seed`)
- [x] Full verification (typecheck, tests, lint, boundaries, build, E2E)
- [x] Limitations documented (`docs/limitations.md`)

## Critical findings fixed

### Security and authorization
- Issue links now authorize the target project and hide deleted or inaccessible targets.
- Deleted comment bodies are no longer returned by the API.
- Issue-sprint links are validated against the issue's project.
- Sprint completion is scoped to the sprint's project.
- Watcher, assignment, and page-comment notifications now filter inactive users and users who
  cannot view the project/space.

### Database and queries
- Added the missing external uniqueness indexes for imported spaces and projects.
- Added hot-path indexes for issue lists, sprints, page trees, comments, labels, watchers,
  notifications, saved filters, and import runs.
- Added checks for watcher/notification parents, sprint dates, and external user identity.
- Issue children now cascade on permanent delete; soft delete cascades to descendants.
- Project stats are optional; SSE and the project list no longer run expensive per-project counts.
- Free-text issue filtering now uses the same tokenizer and GIN index as global search.
- Blocked filters ignore deleted and cross-project blockers.
- Search indexing is capped below PostgreSQL's tsvector limit.
- Issue body clearing now keeps `body_text` and `search_body` consistent.
- Moving an issue without neighbours no longer loads the whole project.
- Page descendant walks are scoped to the space.
- Replaced the rank append algorithm that exhausted after roughly 40 siblings.
- Nightly cleanup now removes expired sessions, login tokens, rate limits, and stale import
  secrets.

### Importer
- Imported attachment references are rewritten to local attachment IDs.
- Resume persists and restores full config (`spaceKeyMap`, `userOverrides`,
  `includeVersionHistory`).
- Dry runs cannot be resumed as real commits.
- Resume can recover encrypted credentials from the run secret.
- Changed imported spaces are updated instead of always skipped.
- Cancellation is checked between spaces/pages and leaves a resumable run.

### UI and accessibility
- Backlog rows now use a five-column grid and no longer wrap one character per line.
- Issue tables scroll inside their card and hide non-essential columns below 1100/640 px.
- Disabled buttons and controls have a visible disabled state.
- Added the missing danger badge and raised light-theme done/border/focus contrast.
- Added document typography and Japanese tracking/`palt` overrides.
- Viewer mode hides create/bulk controls, disables inline edits and detail fields, and hides the
  comment composer.
- The shell no longer steals focus on every Escape; palette state resets on close.
- Command palette result labels no longer call issues “Page”.
- The page tree is removed from the tab order when the mobile drawer is closed.
- Screenshots now wait for the Japanese page, and timeline/dark-mode captures were added.

## Verification

- `pnpm typecheck`: passed
- `pnpm test`: 127 core, 12 importer, 11 editor, 3 storage tests passed
- `pnpm lint`: passed with one pre-existing specificity warning
- `pnpm boundaries`: passed
- `pnpm build`: passed
- `pnpm test:e2e`: 13 passed
- `pnpm screenshots:seed`: regenerated all screenshots, including timeline and dark mode

## Remaining limitations

See `docs/limitations.md`. The main unresolved audit items are page/comment/attachment retention
beyond 30 days, updating existing imported comments/attachments, applying source page moves on
rerun, admin i18n, and full viewer parity on board/backlog drag controls.
