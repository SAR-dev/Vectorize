# Sprint 2 — demo, retro, and security review

**Sprint goal:** a project's issues can be created, filtered, edited inline, and transitioned;
authorization is proven by a table-driven test.

**Result:** the core vertical slice is complete. Virtualized columns/grouping, quick-create rows,
label CRUD/bulk actions, and the full S2-03 table feature set are recorded as follow-ups rather than
silently claimed.

## Demo script

1. Open a project from `/projects` and land on `/p/KEY/list`.
2. Press `c`, type a Japanese title, and press Enter. The issue appears in the list.
3. Type `請求書` in the filter bar, press Enter, and show the matching row; remove the chip.
4. Click the issue, edit the title/description/assignee/priority/estimate/dates, and close the
   panel; the list refresh keeps the change.
5. Add a `blocks` link to another issue, then show the blocked-by notice.
6. Open **Workflow**, add a status, toggle a matrix transition, set a rule, and delete a status with
   a replacement.

## What shipped

| Task | State |
|---|---|
| S2-01 authz matrix, 404/403 behavior | Done |
| S2-02 issue CRUD, number allocation, hierarchy, events, optimistic locking | Done |
| S2-03 list/table, keyset pagination, filter chips, Japanese text | Partial: no virtualization, sorting, grouping, or inline table editing yet |
| S2-04 workflow editor: statuses, matrix, rules, delete with replacement | Done |
| S2-05 query AST, whitelisted SQL, fuzz + injection tests | Done |
| S2-06 filter bar, chips, personal saved filters | Done; autocomplete remains a follow-up |
| S2-07 global create dialog `c`, Enter/Cmd+Enter, IME guard | Partial: quick-create rows not built |
| S2-08 detail side panel, inline properties, conflict preserving draft | Done |
| S2-09 issue links and blocked-by display | Done |
| S2-10 labels and bulk actions | Partial: labels render/toggle; label CRUD and bulk actions not built |
| S2-11 design-system-review skill and i18n keys | Done |
| S2-12 demo/retro/security/graph update | This document |

## Test evidence

- `pnpm test`: query parser fuzz test, table-driven authz matrix, and Testcontainers integration
  suites for 50 parallel creates, hierarchy, optimistic conflicts, query filters (including
  Japanese and injection strings), links/blocking, soft delete, and workflow editing.
- `pnpm test:e2e`: project → issue create → Japanese filter → detail edit → workflow screen.
- `pnpm typecheck`, `pnpm lint`, `pnpm boundaries`, `pnpm build` pass.

## Retro

**Keep:** the parser/AST boundary. Keeping SQL generation behind a whitelist made the injection and
negation tests straightforward.

**Change:** budget list-view polish separately from the domain service. The service and query work
landed cleanly; virtualized columns and grouping need their own task instead of stretching S2-03.

**Action (Sprint 3):** add the rank service and board/backlog views before returning to table
virtualization; reuse the existing `listIssues` pagination for the backlog.

## Security review (Sprint 2 scope)

| Check | Result |
|---|---|
| Authorization | Matrix test covers role × action × resource × `default_role` × archived. Integration tests prove non-members get `NOT_FOUND` and viewers get `FORBIDDEN` on writes. |
| Data leaks | Private projects and their issues stay invisible; list/detail use the same `can()` path. |
| Input | Zod validates all tRPC inputs; parser emits an AST; SQL builder whitelists fields and parameterizes values. Fuzz and injection tests pass. |
| Files | Not in scope this sprint. |
| Secrets | No new secrets; auth rules unchanged. |
| Auth flow | Unchanged from Sprint 1; E2E still covers scanner-safe GET, cookie flags, and lockout. |
| Rate limits | Unchanged; nightly purge remains a follow-up. |

## Follow-ups

1. S2-03 remainder: TanStack Virtual, sort/group, inline table cells, 100k-row profile.
2. S2-07 quick-create rows at the bottom of list groups.
3. S2-10 label CRUD and bulk actions (up to 200 issues).
4. Filter autocomplete from project statuses, members, labels, and sprints.
5. `ratelimit:purge` worker job.
