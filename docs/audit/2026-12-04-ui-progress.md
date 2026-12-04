# UI flow implementation progress — 2026-12-04

Source plan: [`2026-12-04-jira-flow-comparison.md`](./2026-12-04-jira-flow-comparison.md).
Design contract: [`docs/ui-guide.md`](../ui-guide.md) and `packages/ui/src/tokens.css`.
Code-level reconciliation: [`docs/jira-parity/gap-analysis.md`](../jira-parity/gap-analysis.md) —
some items marked complete here are partial in `develop`.

## Status legend

- `[ ]` not started
- `[~]` in progress / partial
- `[x]` implemented and checked
- `[!]` blocked or intentionally deferred with a reason

## P0 — core flow

- [x] **UX-01** Project shell, `/p/[key]` Summary, project sidebar, project switcher
- [x] **UX-02** Home rebuilt as For you (assigned, due soon, mentions, starred, worked on, viewed)
- [x] **UX-03** Issue-detail continuity (panel → full page → return to origin)
  - Panel links carry `?from=` and `returnTo=`; `/browse` keeps the project shell; list query and issue selection are restored.
  - Board, backlog, and timeline restore the selected issue but not every quick filter; that state is still local.
- [x] **UX-04** Backlog rebuilt as a planning surface
- [x] **UX-05** Board sprint header, quick filters, card menu, per-column create
  - Cards use a priority mark and avatar only; “Unassigned” text is gone, and full columns scroll
    instead of shrinking cards.
- [x] **UX-06** Global Create + project switcher
  - Header Create and `c` open the issue dialog with the current project; non-project pages show a project picker.
- [x] **UX-07** Projects directory as launcher (starred/recent, open Summary)

## P1 — daily speed

- [x] **UX-08** List: basic filter builder, advanced query, column/field visibility, J/K
  - Status, assignee, and priority are lozenge/avatar/mark menus; native row selects are gone.
- [x] **UX-09** Timeline interactions (move/resize/create/dependency warning)
- [x] **UX-10** Create issue: create another, description, more fields, global entry
- [x] **UX-11** Search: recent/starred, saved views, basic/advanced
- [x] **UX-12** Notifications inbox tabs, unread filter, bulk read
- [x] **UX-13** Space context shell and switcher
- [x] **UX-14** Settings navigation in project/space shell

## P2 — consistency and polish

- [x] **UX-15** Shared page header pattern
- [x] **UX-16** Per-page empty/loading/error states
- [x] **UX-17** Mobile project nav drawer and sticky primary action
- [x] **UX-18** Keyboard map (`c`, `g`, `j/k`, `[`, `?`)
- [x] **UX-19** Shared density/card-field settings

## Verification

- [x] `pnpm lint`
- [x] `pnpm typecheck`
- [x] `pnpm test`
- [x] `pnpm build`
- [x] `pnpm boundaries`
- [x] `pnpm design:audit`
- [x] Light/dark desktop/mobile screenshot capture
- [x] Rendered-page consistency audit (headers, empty states, cards, overflow)
- [x] Japanese text review (seed data + editor fixtures)

## Visual consistency pass — 2026-12-04

- Captured 13 main routes at 1440 px and 390 px in light and dark.
- Standardized project views: page eyebrow carries `KEY · project name`; the title names the view
  (`List`, `Board`, `Backlog`, `Timeline`, or the project on Summary).
- Migrated remaining main-surface legacy `.page-head` blocks to `PageHeader` and legacy `.empty`
  blocks to `EmptyState`.
- Removed the radial gradient from legacy empty surfaces so empty states match the no-gradient
  design contract.
- Fixed the long CLI sample in the Imports empty state so it scrolls inside its card instead of
  widening the page.
- Rendered audit result: one `h1` and one shared header per main route; no page-level horizontal
  overflow. The only mobile off-canvas elements are the intentionally closed navigation drawer.

## Jira parity Slice 4 — 2026-12-04

- Removed the duplicate global Settings entry, `/dev/ui` from all product navigation, and the
  duplicate project card/select; one project identity block now owns the switcher.
- Empty states on List, Notifications, Timeline, and board columns each own one action.
- Summary “Recent activity” is relabeled “Recent notifications” because that is the data source.
- Date inputs inherit the browser locale; read dates use the app locale. Drag-to-link is a v1
  non-goal. Timeline trailing units are clamped and the Today label no longer covers the current
  month label.

## Jira parity Increment 2 Slice D — 2026-12-04

- Custom fields can be enabled as List columns from the Fields menu.
- Text, textarea, and URL field values are included in search text on write and reindex.
- Custom-field query filters and Jira import mapping remain follow-ups.

## Jira parity Increment 3 — 2026-12-04

- Worklogs/time tracking in issue detail and full page.
- Assignee/priority board swimlanes persisted per project.
- Reports page with sprint velocity and burndown.
- Owner-only daily/weekly saved-filter email subscriptions.
- CSV issue export/import with core and custom fields.

## Notes / decisions

- Keep the calm, document-first visual language. Borrow Jira's flow hierarchy, not its density or
  enterprise chrome.
- The project shell is the structural change; content views should stop duplicating tabs/headers.
- Rebuilds: Home, Backlog, project layout. Everything else is a targeted change.
- Screens are implemented. Acceptance debt remains for issue-panel return context, drag-created
  timeline dependencies, and a few empty-state actions; see
  [`2026-12-04-jira-flow-comparison.md`](./2026-12-04-jira-flow-comparison.md) §9.
