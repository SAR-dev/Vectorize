# Increment 3 — Functional depth (complete)

Status: **complete.** Worklogs, board swimlanes, sprint reports, saved-filter subscriptions, and CSV
import/export are implemented and verified.

## 1. Worklogs (time tracking)

- New `worklogs` table: issue, author, started date, seconds, comment, timestamps.
- Issue detail and full page show a **Time tracking** card: total logged, entries, add/edit/delete.
- Authors edit/delete their own entries; project admins can edit/delete any. Viewers read only.
- Duration is validated between 1 minute and 24 hours; comments are capped at 2,000 characters.
- Worklogs write `worklog_added` / `worklog_updated` / `worklog_deleted` issue events and publish an
  issue update for live views.
- Remaining estimate is not auto-adjusted because a project estimate may be points or hours.
  Manual remaining-estimate tracking is a follow-up.

## 2. Board configuration

- `projects.board_swimlane` stores `none`, `assignee`, or `priority`.
- The Board toolbar exposes a swimlane selector for project admins.
- Columns render swimlane headers and counts; drag/drop still works across groups.
- Epic swimlanes and saved per-user board views are follow-ups.

## 3. Sprint reports

- `/p/[key]/reports` shows a sprint velocity table and a burndown view from `sprint_daily_stats`.
- Viewers can read reports; no new mutation procedure.
- Reports use the latest daily snapshot per sprint. A dedicated snapshot command already runs at
  03:00 UTC in the scheduler.

## 4. Saved-filter subscriptions

- New `filter_subscriptions` table: filter, user, cadence (`daily`/`weekly`), last sent.
- A saved filter owner can choose **No email / Daily email / Weekly email** in the List saved-filter
  row.
- The worker sends due digests on its email tick and supports `app digests:send` for a manual run.
- Digest email includes up to 10 matching issues and a link to the filtered list.
- Only the filter owner can subscribe; shared filters are read-only for other users.

## 5. CSV import/export

- List header: **Export CSV** downloads all non-deleted project issues with core fields, custom
  fields, and a stable header.
- **Import CSV** accepts a file up to 5 MB. `Summary` is required; `Description`, `Type`, `Status`,
  `Assignee`/`Assignee email`, `Priority`, `Estimate`, `Start date`, `Due date`, and custom-field
  columns are recognized by name or key.
- Custom select/multi-select/user values resolve by label/name; unknown values are skipped.
- Import is all-or-nothing in one transaction. A row with a missing required custom field aborts the
  import with the validation error.
- Export includes archived custom fields; import only maps active fields.

## Verification

- Core: worklog CRUD/authz/validation, board swimlane authz, report summaries/burndown, subscription
  due/mark-sent, CSV parse/export/import round-trip.
- E2E: log time and total, board swimlane selector, reports empty state, CSV export/import, and
  saved-filter subscription.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, `pnpm boundaries`.

## Follow-ups

- Manual remaining estimate / time reports by user and project.
- Epic swimlanes and persisted per-user board views.
- CSV import error report with row numbers and partial-import mode.
- Custom-field query filters.
- Jira worklog/board/report import mapping.
