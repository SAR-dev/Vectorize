# M2 hardening slice

**Goal:** close the highest-impact Sprint 2 gaps before starting Sprint 4 feature work.

## Closed in this slice

| Gap | Result |
|---|---|
| S2-08 conflict draft | Refresh now reloads the latest `version` while keeping the unsaved title, description, estimate, and dates in the panel. Covered by a two-page Playwright conflict test. |
| S2-10 label CRUD | Create/update/delete label service, tRPC endpoints, and detail-panel create/delete controls with issue-label cascade. Integration test covers create → rename → attach → delete. |
| S2-10 bulk actions | `bulkUpdateIssues` validates 1–200 issues in one project and rolls back as one transaction. UI selection column and bar support status, assignee, priority, and delete. Integration and Playwright tests cover priority, status, and delete. |

## Still open from S2/S3

- S2-03: TanStack Virtual rows, server-side sort/group/collapse, inline table-cell editing,
  invisible infinite scroll, 100k-row profile.
- S2-06: filter autocomplete.
- S2-07: quick-create rows.
- S3-01/02: dnd-kit precise/keyboard drag, swimlanes, blocked-target feedback, rule dialog,
  screen-reader announcements, SSE invalidation.
- S3-03: sprint edit UI and naming a new destination sprint on completion.
- S3-04: burndown chart UI.
- S3-05: neighbour locking under concurrent reorders and a randomized property test.
- S3-06: view state in URL.
- S3-07: permanent delete and 30-day purge.
- S3-08: Comments/Activity/All tabs (comments arrive in Sprint 4).
- S3-09: large seed and k6 profile.

## Verification

- `pnpm lint`, `pnpm typecheck`, `pnpm boundaries`, `pnpm build`.
- `pnpm test`: includes label CRUD, bulk priority/status/delete, conflict-adjacent version behavior,
  and the existing Sprint 1–3 suites.
- `pnpm test:e2e`: 5 flows, including bulk actions and two-page conflict draft preservation.

## Second hardening slice — table view

Closed:
- Server-side sorting for key, title, status, priority, due, created, and updated.
- Client grouping by status, assignee, priority, or sprint with group counts.
- Window virtualization for the flat list plus automatic keyset loading near the end.
- Inline status, assignee, and priority edits from the table.
- A core integration test for key/priority ordering.

Remaining:
- Inline estimate/date/label edits and column toggles.
- Server-side group counts across pagination.
- The 100k-row / 60 fps profile (the virtualizer is in place, but the large seed is still missing).

## Third hardening slice — table polish and trash purge

Closed:
- Sortable headers and server-side ordering for key, title, status, priority, due, created, updated.
- Grouping by status, assignee, priority, and sprint with counts.
- Window virtualization plus automatic keyset loading near the end of the list.
- Inline status, assignee, and priority edits.
- Filter autocomplete from fields, statuses, members, labels, and sprints.
- Quick-create row with an IME guard.
- Permanent delete from trash and `trash:purge [--days 30]` in the worker.
- E2E coverage for bulk actions, grouping, quick-create, and two-page conflict drafts.

Still open:
- Inline estimate/date/label edits, column toggles, and server-side group counts.
- Large seed + 100k-row/60 fps profile.
- dnd-kit keyboard/precise board drag, swimlanes, SSE.
- Burndown chart, sprint edit UI, URL view state, Comments/Activity/All tabs.

## Fourth hardening slice — drag, live updates, large seed

Closed:
- dnd-kit board drag with pointer and keyboard sensors, sortable columns, precise neighbour ranks,
  drag overlay, and a keyboard move fallback.
- SSE project events from `pg_notify`, delivered after commit, filtered to projects the session can
  view; list and board reload on remote changes. Playwright proves a board update within the
  two-second target.
- `pnpm db:seed:large`: deterministic 100k-issue PERF project with English/Japanese titles and
  fixed-width ranks. Ran locally in 18 seconds.
- `trash:purge` and permanent delete.

Still open:
- Swimlanes and the transition rule dialog on the board; screen-reader drag announcements beyond
  dnd-kit defaults.
- Browser 60 fps/100k profile measurement in CI (the seed and virtualizer exist; no automated
  frame-budget check yet).
- Inline estimate/date/label edits and column toggles.
- Server-side group counts across pagination.
- Sprint edit UI, burndown chart, URL view state.
- Rank neighbour locking and a randomized property test.
- Comments/Activity/All tabs (Sprint 4).
