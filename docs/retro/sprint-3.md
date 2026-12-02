# Sprint 3 — board, backlog, sprints, ranks

**Sprint goal:** the full issue lifecycle in three views, with sprint planning and keyboard-accessible
drag and drop.

**Result:** the board/backlog vertical slice is working, including rank generation, sprint
start/complete, and trash/restore. Live SSE updates, the full dnd-kit keyboard model, burndown UI, and
the 100k-row performance profile remain follow-ups.

## Demo script

1. Open `/p/KEY/board`. Show columns from the project workflow and the active-sprint/all scope.
2. Drag a card to another column; invalid transitions return an error and the card stays put.
3. Use the card's **move** select as the keyboard fallback.
4. Open `/p/KEY/backlog`; create a sprint, move an issue into it, start it, then complete it to the
   backlog.
5. Delete an issue from the detail panel and restore it from **Trash**.
6. Run `pnpm --filter @app/worker cli ranks:rebalance --project KEY` and
   `pnpm --filter @app/worker cli sprints:snapshot`.

## What shipped

| Task | State |
|---|---|
| S3-01 board columns, cards, scope toggle, drag, transition validation | Done with native DnD; dnd-kit runtime and precise in-column ordering remain |
| S3-02 keyboard move fallback, screen-reader labels, SSE invalidation | Partial: keyboard select works; SSE not built |
| S3-03 backlog sections, sprint create/start/complete/delete, move issues | Done; destination choice is present |
| S3-04 `sprint_daily_stats` snapshot service + worker command | Done; burndown chart UI is a follow-up |
| S3-05 fixed-width base62 rank service, between/append, rebalance CLI, tests | Done |
| S3-06 view state in URL, saved filters | Saved filters done in Sprint 2; URL state remains |
| S3-07 soft delete, trash, restore | Done |
| S3-08 activity feed | Detail panel activity list done; Comments/Activity/All tabs remain |
| S3-09 large seed + k6 harness | Not built |
| S3-10 demo/retro/security/graph update | This document |

## Test evidence

- `pnpm test`: rank unit tests plus Testcontainers coverage for rank ordering, sprint start/complete,
  snapshot rows, soft delete/restore, and the existing Sprint 1–2 suites.
- `pnpm test:e2e`: the issue flow now also moves a board card and creates a sprint.
- `pnpm typecheck`, `pnpm lint`, `pnpm boundaries`, `pnpm build` pass.

## Retro

**Keep:** making rank a pure module with a fixed-width invariant. It made board ordering testable
without a DOM and gave the rebalance command a clear contract.

**Change:** the board currently reloads after each move. The next pass should apply an optimistic
card move and reconcile with the server, which also sets up SSE invalidation cleanly.

**Action (Sprint 4):** add SSE invalidation and the full dnd-kit keyboard model before adding more
views; otherwise every new surface will duplicate the refresh logic.

## Security review (Sprint 3 scope)

| Check | Result |
|---|---|
| Authorization | Board/backlog/trash routes resolve project access; sprint and rank mutations use project `move_content`/`restore` checks. |
| Data leaks | Deleted issues disappear from list/board/backlog; trash requires admin `restore`. |
| Input | Sprint dates/names and move inputs are Zod-validated; rank neighbours are validated before SQL writes. |
| Files | Not in scope. |
| Secrets | No new secrets. Worker commands read only `DATABASE_URL`. |
| Auth flow | Unchanged; E2E still covers login and cookies. |
| Rate limits | Unchanged; purge job remains a follow-up. |

## Follow-ups

1. dnd-kit keyboard drag + precise in-column reordering and optimistic updates.
2. SSE invalidation for board/list changes (< 2 s).
3. Burndown chart from `sprint_daily_stats`.
4. `db:seed --scale large` and the k6 100k-row profile.
5. Activity/Comments/All tabs in the detail panel.
6. `ratelimit:purge` worker job.
