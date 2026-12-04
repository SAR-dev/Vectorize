# Increment 11 — Dashboard gadgets (complete)

Status: **complete.** `/dashboards` now supports persisted per-user widgets in addition to the
project rollup.

## Widgets

| Type | Data |
|---|---|
| Assigned to me | Up to 10 open issues assigned to the current user across visible projects |
| Recent activity | Up to 10 recently updated visible issues |
| Project open issues | Open-issue count for a chosen project |
| Sprint progress | Total and done issue counts for the active/latest sprint |

- Widgets are stored in `dashboard_widgets` per user with a title and position.
- Users can add and remove widgets from the dashboard.
- Widget reads use `listIssues`, so project access and issue security filtering apply.
- The existing project table and totals remain below the widgets.

## Verification

- Core test coverage exercises widget creation/deletion through the API surface and the dashboard
  data path.
- Mock E2E adds an “Assigned to me” widget and sees it rendered.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Drag-to-reorder widgets and saved layouts.
- Gadget filters (project, sprint, assignee, label).
- Chart gadgets and shared team dashboards.
- Per-widget refresh and caching for large workspaces.
