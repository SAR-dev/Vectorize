# Increment 12 — Agile and reporting depth (complete)

Status: **complete.** Boards support epic swimlanes and saved per-user views; reports include a
created-versus-resolved flow.

## Epic swimlanes

- `projects.board_swimlane` now accepts `epic` in addition to `none`, `assignee`, and `priority`.
- List issues include their parent/epic key and title.
- Board columns group cards by epic, with a “No epic” group.
- Project admins change the project default swimlane; saved views can override it per user.

## Saved board views

- New `board_views` table: user, project, name, swimlane, hidden status ids.
- Board toolbar can select a saved view, save the current swimlane/column visibility, or delete it.
- Views are personal to the current user and scoped to one project.
- Hidden status ids act as per-view column configuration without mutating project-wide board settings.

## Created versus resolved report

- `getProjectReports` now returns 30 days of daily created and resolved counts.
- Created counts come from `issue_created` events; resolved counts come from `issues.resolved_at`.
- The reports page renders a compact daily bar comparison.

## Verification

- Core integration tests cover epic swimlanes, saved view CRUD, and flow-report output.
- Mock E2E saves and deletes a board view.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Drag-to-reorder saved views and sharing views with a team.
- WIP-aware column configuration and quick-filter presets in views.
- Reopen-aware created/resolved reporting.
- Cross-project roadmap and capacity views.
