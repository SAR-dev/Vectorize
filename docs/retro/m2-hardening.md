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
