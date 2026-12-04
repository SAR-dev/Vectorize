# Increment 2 — Custom fields and issue types (spec)

Status: **Slice A implemented; UI slices pending approval.** The schema, migration, core validation,
and tests are in place. The settings/create/detail/list UI is not shipped.

## 1. Why

Jira-like issue work needs more than the fixed five issue types and the fixed field set. Teams need
a small number of project-specific types and fields without Jira's schemes, screens, and
permission schemes. This spec adds the minimum useful version and keeps the calm, zero-config
default.

## 2. Goals

- A project admin can define issue types and custom fields for that project.
- Every issue keeps the existing hierarchy rules through a stable **base type**.
- Custom fields appear on create, detail, and optionally as list columns.
- Existing issues and imports keep working; the migration is forward-only and lossless.
- English and Japanese UI labels stay equal; user-entered field names are data, not catalog keys.

## 3. Non-goals

- No global field/type schemes, screen schemes, or field-permission schemes.
- No per-transition required fields or validators.
- No formula, rollup, cascading, or calculated fields.
- No field-level security or issue security levels.
- No custom fields on board/backlog cards in this increment.
- No Jira custom-field import in this increment; the post-v1 importer maps them later.
- No custom-field query filters in the first slice; list display comes first.

## 4. Concepts

### 4.1 Issue types

Each project owns a set of issue types. A type has a **base type** from the existing enum
(`epic`, `story`, `task`, `bug`, `subtask`) and a user-facing key/name/icon/color. Hierarchy,
Gantt behaviour, and status rules continue to use the base type, so renaming a type or adding
“Spike” as a task cannot break the tree.

- Every project is seeded with one type per base type, keyed by the base name (`task`, `bug`, …).
- Exactly one non-archived type is the default for new issues.
- A type with issues can be renamed and archived, but not deleted. Archiving requires choosing a
  replacement for future issues; existing issues keep the archived type.
- `key` is immutable after creation; `name`, `icon`, `color`, and `position` can change.

### 4.2 Custom fields

A custom field belongs to one project and has a stable `key`, a name, a type, a config, an optional
required flag, and a position.

Supported types in this increment:

| Type | Value | Config |
|---|---|---|
| `text` | string | `maxLength` |
| `textarea` | string | `maxLength` |
| `number` | number | `min`, `max`, `precision` |
| `select` | option id | `options: [{id,label,color?}]` |
| `multi_select` | option id[] | `options: [{id,label,color?}]` |
| `date` | `YYYY-MM-DD` | — |
| `checkbox` | boolean | — |
| `user` | user id | `memberOnly` (default true) |
| `url` | string | — |

- `key` is immutable after the field has a value; it matches `[a-z][a-z0-9_]{1,39}`.
- A field with values can be renamed, reordered, and archived, but not deleted.
- Required fields are enforced on create and on any update that clears them.
- Existing issues may lack a value for a field that becomes required. The admin must provide a
  default/backfill or leave the field optional; the UI must explain this before saving.

### 4.3 Layout

One fixed layout, no screen schemes:

- **Create issue:** issue type, summary, status, assignee, priority; required custom fields; the
  existing “More fields” disclosure holds optional custom fields.
- **Issue detail:** core fields first, then custom fields in position order in the same properties
  component used by the panel and full page.
- **List:** custom fields can be enabled as columns through the existing Fields menu. They are off
  by default. Board/backlog cards do not render custom fields in this increment.

## 5. Data model

### 5.1 `project_issue_types`

```text
id            uuid primary key
project_id    uuid not null references projects(id) on delete cascade
key           varchar(20) not null
name          text not null
base_type     issue_type not null          -- existing enum
icon          text not null default 'task'
color         text
position      integer not null
is_default    boolean not null default false
archived_at   timestamptz
created_at    timestamptz not null default now()
```

Constraints and indexes:

- unique `(project_id, key)`; case-insensitive unique `(project_id, lower(name))` for non-archived
  rows if the database supports the partial expression.
- one default per project: partial unique index on `(project_id)` where `is_default` and
  `archived_at is null`.
- index `(project_id, position)`.

### 5.2 `project_fields`

```text
id            uuid primary key
project_id    uuid not null references projects(id) on delete cascade
key           varchar(40) not null
name          text not null
type          field_type not null
config        jsonb not null default '{}'
required      boolean not null default false
position      integer not null
archived_at   timestamptz
created_at    timestamptz not null default now()
```

Constraints and indexes:

- unique `(project_id, key)`.
- index `(project_id, position)`.
- `field_type` enum: `text`, `textarea`, `number`, `select`, `multi_select`, `date`, `checkbox`,
  `user`, `url`.

### 5.3 `issue_field_values`

```text
issue_id      uuid not null references issues(id) on delete cascade
field_id      uuid not null references project_fields(id) on delete restrict
value         jsonb not null
updated_at    timestamptz not null default now()
primary key (issue_id, field_id)
```

- Validate shape, option ids, member ids, and required flags in `packages/core`, never only in UI.
- Index `(field_id)` for reports and future filtering.
- No soft delete: the row is deleted when a value is cleared.

### 5.4 `issues`

Add `issue_type_id uuid references project_issue_types(id)` and backfill it from the existing
`type`:

1. Create the new tables and seed one type per base type for every existing project.
2. Add `issue_type_id` as nullable.
3. Backfill `issue_type_id` by matching `(project_id, base_type = issues.type)`.
4. Set `issue_type_id` not null after the backfill.
5. Keep `issues.type` as the base type for hierarchy and existing queries. New writes set both.

This is one forward-only migration for a self-hosted deployment. Do not edit it after merge.

## 6. API and authorization

Project admin only:

- `projects.issueTypes.list/create/update/archive`
- `projects.fields.list/create/update/archive/reorder`

Editor:

- `issues.create` and `issues.update` accept `issueTypeId` and `fieldValues`.
- `fieldValues` is keyed by field id: `Array<{fieldId: string, value: JsonValue | null}>`.

Viewer:

- read issue types and fields with the issue detail/list response.

Rules:

- Every mutation resolves project access first and uses `NOT_FOUND` for inaccessible projects.
- Definition mutations run in one transaction and write an audit event.
- Issue writes validate type/field ownership by `project_id`, then write values and the issue event
  in the same transaction.
- New event types: `issue_type_changed`, `field_changed` (payload has field key, from/to).
- Notifications are not generated for field changes in this increment.

## 7. Search and reporting

- `text`, `textarea`, and `url` values are appended to the issue search body on write and included
  in reindex.
- `select`/`multi_select` labels, dates, numbers, and users are not full-text indexed in this
  increment; they are display/filter data.
- Custom-field query filters and saved-filter serialization are a follow-up. Do not ship a filter
  UI that cannot round-trip through the query parser.
- CSV export/import adds custom columns by stable key in a follow-up; unmapped keys are reported.

## 8. UI surfaces

- **Project settings:** `Settings → Issue types` and `Settings → Fields`.
  - Type editor: key (create only), name, base type (create only), icon, color, default, archive.
  - Field editor: key (create only), name, type (create only), required, config, options, position,
    archive.
  - Japanese labels and long option names tested.
- **Create issue:** type picker uses the project’s types; required custom fields block submit with
  an inline error.
- **Issue detail:** shared `IssueProperties` renders custom fields after core fields. Dates use the
  app locale for display; inputs follow the browser date control.
- **List:** Fields menu lists custom fields; selected columns persist per user.
- **Dev gallery:** add the new field controls (select, multi-select, checkbox, date) to `/dev/ui`.

## 9. Migration and rollout

1. Write the migration and backfill; run it on the seed and a copy of the large seed.
2. Ship schema + core + read-only API and feature flag `project_fields` off.
3. Enable settings UI for admins on a test project.
4. Enable create/detail values and list columns.
5. Update `docs/features.md`, `docs/limitations.md`, and the Jira parity gap analysis.

Rollback: the additive tables can stay; disable the feature flag and stop writing values. Never
drop the columns in the same release.

## 10. Acceptance criteria

- **Types**
  - A project has five seeded types; exactly one default.
  - Creating a type with a custom name but base type `task` follows task hierarchy rules.
  - An epic type cannot have a parent; a subtask type requires one.
  - A type with issues cannot be deleted; archival requires a replacement default.
  - A viewer cannot create, update, or archive types; an editor cannot either; admin only.
- **Fields**
  - A field key is immutable after its first value.
  - Required text/number/select/date/user values are enforced on create and clear.
  - Select values reject unknown option ids; user values reject non-members.
  - A field with values cannot be deleted; archive hides it from new issues but keeps rendering on
    existing issues.
- **Issues**
  - Existing issues keep their current type and gain a matching `issue_type_id`.
  - Creating and updating an issue writes values, the issue event, and the issue row in one
    transaction.
  - Panel and full page render the same custom fields through the shared properties component.
  - List columns show only enabled fields and do not break virtualization.
- **Migration**
  - Seed and large-seed copies migrate without data loss; issue numbers and ranks are unchanged.
  - The migration is forward-only and idempotent only through the normal migration runner.
- **Authorization and i18n**
  - Every new procedure has allowed/forbidden/not-found tests.
  - EN/JA settings labels do not clip; long field and option names wrap.
- **Performance**
  - List query count does not grow per row (fetch values in one query).
  - 100k-issue seed list remains within the existing p95 budget.

## 11. Slice order

1. **Spec approval + ADR note.** Confirm scope, field types, and the required-field backfill rule.
2. **Schema + core.** Tables, migration, backfill, validation, authz tests.
3. **Settings UI.** Issue types and fields editors in project settings.
4. **Issue create/detail.** Type picker, required fields, shared properties rendering.
5. **List columns + search text.** Column chooser, value loading, search body update.
6. **Docs and seed.** Fixtures, feature/limitations updates, Jira parity status.

Each slice is PR-sized and ends with typecheck, test, lint, build, `design:audit`, and the relevant
Playwright flow.

## 12. Risks and open questions

1. **Product scope:** this reopens the v1 non-goal. Confirm the product owner accepts the extra
   settings surface and migration risk.
2. **Required fields on existing issues:** backfill defaults or allow missing values until edited?
   Recommendation: allow missing values, block only new writes that omit them, and show “Not set”
   in the UI.
3. **Type duplication:** `issues.type` (base) and `issue_type_id` (display) both exist. Keep both
   until a later cleanup; never let the UI write a mismatched pair.
4. **Deleted/archived definitions:** archive, never hard-delete once used. Preserve labels in
   historical events.
5. **Search:** text values in the search body need a reindex. Select/date filters are follow-up.
6. **Jira import:** the post-v1 importer must map custom fields to definitions; unknown fields are
   reported, not dropped silently.
7. **Field options:** JSONB options are simple but renaming an option changes historical display.
   Use stable option ids and render current labels; record the old label in the event payload.
8. **Multi-select filters and card fields:** out of scope until the base increment is stable.

## 13. Decision log

| Date | Decision | Owner |
|---|---|---|
| 2026-12-04 | Add project-level issue types and custom fields without Jira schemes/screens; base type preserves hierarchy. | Product/engineering |
| 2026-12-04 | Required custom fields block new writes but do not retroactively invalidate existing issues. | Product/engineering |

## 14. Implementation log

### 2026-12-04 — Slice A

- Added `project_issue_types`, `project_fields`, `issue_field_values`, and `project_events`.
- Added `issues.issue_type_id` with a forward-only migration that seeds five types per existing
  project, backfills every issue by base type, then sets the column not null.
- Added `seedProjectIssueTypes`; project creation and both seed scripts now create types.
- Added core functions for type/field CRUD, archive, reorder, value validation, value persistence,
  and project audit events.
- `createIssue` resolves the issue type (explicit id, base-type match, or project default), validates
  required fields on create, and stores values in the same transaction.
- `updateIssue` validates provided values, enforces required-on-clear, and writes `field_changed`
  events.
- Added 10 integration tests covering seeding, hierarchy, defaults, archiving, required values,
  option-in-use, field archiving, authz, cross-project rejection, and stored base type.
- Validated on the local database: 460 seeded types, 0 issues without `issue_type_id`, 0 projects
  without types.
- Still pending: routers, settings UI, create/detail fields, list columns, search text, docs/seed
  fixtures.

### 2026-12-04 — Slice B

- Added tRPC procedures for issue-type and field list/create/update/archive/reorder.
- Added project settings pages and navigation: `/settings/issue-types` and
  `/settings/custom-fields`.
- Added the `Checkbox` primitive and fixed `Field`/`DialogHeader` to use flex layout instead of the
  legacy 12-column `.grid` class.
- Settings UI creates/renames/defaults/archives types and creates/renames/reorders/archives fields;
  select options are edited as one label per line.
- The **Required** control is visible but disabled until the issue create/detail forms collect
  custom fields (Slice C), so an admin cannot break issue creation before then.
- Added a mock E2E test for both settings surfaces.
- Still pending: create/detail values, list columns, search text, import mapping, docs/seed fixtures.

### 2026-12-04 — Slice C

- `IssueDetail` now includes the resolved `issueType` and `fieldValues`; the router serializes field
  definition dates.
- `issues.create`/`update` accept `issueTypeId` and `fieldValues`.
- The create dialog fetches the project’s types and fields, uses custom type names, renders required
  fields, validates them client-side, and submits values in the same transaction.
- The shared `IssueProperties` component renders and edits custom fields in both the panel and full
  page. Text-like values commit on blur; select/checkbox/multi/user commit on change.
- Enabled the Required control in settings now that issue forms collect fields.
- When a project has required fields, the List quick-add row is replaced by a button that opens the
  full create dialog, so required fields cannot be bypassed.
- Added a mock E2E test for required validation and detail rendering.
- Still pending: list columns, search text, import mapping, docs/seed fixtures.

### 2026-12-04 — Slice D

- `listIssues` now attaches a batched custom-field value map, so list rendering does not add a query
  per row.
- The List Fields menu can enable custom-field columns; values render with the shared label helper.
- `text`, `textarea`, and `url` values are included in `search_body` on create/update and in
  `search:reindex`.
- Added a focused integration test for create/update/reindex search text and an E2E assertion for a
  custom column.
- Remaining: custom-field query filters (follow-up), Jira custom-field import mapping (post-v1
  importer), and seed fixtures.
