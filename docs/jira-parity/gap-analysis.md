# Jira parity gap analysis

Status: Phase 1 deliverable, 2026-12-04. Scope: Vectorize `v0.3.4` on `develop`. No app code
changes are included.

Sources:

- `docs/audit/2026-12-04-jira-flow-comparison.md` — page-by-page Jira benchmark and implementation
  status.
- `docs/ui-jira-fix-plan.md` — task-level flow plan.
- `docs/ui-audit-jira-flow.md` — earlier UI audit.
- `docs/audit/2026-12-04-ui-progress.md` — UX-01–UX-19 tracker.
- `docs/future-features.md` — Jira capability matrix and P0–P3 backlog.
- `docs/features.md`, `docs/limitations.md`, `docs/deferred.md`, `docs/jira-parity/README.md`.
- Code inspection guided by `graphify query`, plus the route, router, and core-service inventory.

## 1. Verdict

The flow rebuild shipped more than the old audit implies. Project Summary, the project sidebar,
For you, sprints, backlog sections, board header, per-column create, card menus, basic/advanced
list filters, saved filters, timeline drag/resize, the panel-to-full-page links, and the space shell
all exist.

The remaining gap is three different problems, and they should not be treated as one refactor:

| Program | What it is | Size | Recommendation |
|---|---|---|---|
| **A. Flow finish** | Close the partial items from the Jira flow rebuild | Small, 4 slices | Do first; it makes every later slice testable |
| **B. UI foundation** | Consolidate 557 raw class usages into `@app/ui` and port missing shadcn-style primitives | Medium, incremental | Do inside Program A slices, never as a separate big-bang |
| **C. Functional depth** | Custom fields/types, worklogs, board config, reports, automation, groups, API, dashboards | Large, multi-release | Sequence after the flow is stable; each epic needs its own spec |

The product is already shadcn-style: `@app/ui` uses Radix, CVA, `clsx`, `tailwind-merge`,
`lucide-react`, and `cmdk`, and `theme.css` bridges the canonical tokens into Tailwind. Do not run
`shadcn init`; that would add a second CSS-variable system and break the token contract.

## 2. Status reconciliation

The tracker marks UX-01–UX-19 complete. Code inspection shows these are still partial, so they are
reopened here rather than planned as new work:

| Tracker item | Claim | Actual code | Status |
|---|---|---|---|
| UX-03 | Panel opens full page and returns to origin | Panel links to `/browse/KEY` without `?from=`; `/browse` does not render `ProjectShell`; the full page has no originating-view link | **Partial** |
| UX-05 | Board header, card actions, no clutter | Header, quick filters, per-column create, and card menu exist; cards still render the text “Unassigned” instead of avatar-only | **Partial** |
| UX-06 | Global Create remembers the current project | Header Create still opens a project dropdown; choosing a project routes to `/p/KEY/list?create=1` | **Partial** |
| UX-08 | List inline editing replaces native selects | Status, Assignee, and Priority are still native `<select>` elements in every row | **Partial** |
| UX-09 | Timeline dependency creation | Drag/resize/keyboard/arrows/warnings exist; dependency creation is still in the issue detail panel, not drag-to-link | **Partial** |
| UX-16 | Empty states own their action | Broadly migrated; List filtered-empty and Notifications still rely on page-level actions | **Partial** |

Everything else in UX-01–UX-19 is treated as implemented unless a slice finds otherwise.

## 3. Page-flow gaps

Priority: **P0** breaks the core flow, **P1** slows daily work, **P2** polish.

| ID | Area | Current state and evidence | Target | Priority | AC |
|---|---|---|---|---|---|
| JP-F01 | Create entry | `app-shell.tsx` renders a project dropdown from header Create; the dialog opens only after a project is chosen and the route changes | Header Create and `c` open `NewIssueDialog` immediately with the current project; non-project pages show a project picker inside the dialog | **P0** | JP-AC-01 |
| JP-F02 | Issue continuity and project context | `issue-detail-panel.tsx` links to `/browse/KEY` without `?from=`; `browse/[issueKey]/page.tsx` renders `IssueFullPage` without `ProjectShell`; the crumb always points to List | Panel carries the originating view; `/browse` keeps the project frame; back returns to the exact view and filters | **P0** | JP-AC-02 |
| JP-F03 | Issue fields | Panel/full page render title, assignee, priority, estimate, dates, sprint, component, and versions. Reporter, Parent/Epic, Created, and Updated exist in the catalogs but are not rendered. The title label is still “Title”. | Render Reporter, Parent/Epic, Created, Updated; use “Summary” and a clearly labeled estimate; share one properties component between panel and page | **P1** | JP-AC-03 |
| JP-F04 | List row surfaces | `issue-list-page.tsx` renders native `<select>` for status, assignee, and priority in every row; basic filters, advanced query, saved filters, and bulk actions already exist | Status lozenge plus click-to-edit popover; avatar and priority icon; no native select in rows; failure reverts with a toast | **P1** | JP-AC-04 |
| JP-F05 | Board and backlog surfaces | Board cards show type, key, priority, estimate, labels, and an avatar plus “Unassigned” text; backlog rows mix badge, avatar, and name styles | Card: type icon, key, title, priority icon, avatar only, estimate, due, max two labels. Backlog: one status/assignee/estimate style | **P1** | JP-AC-05 |
| JP-F06 | Summary counts | `p/[key]/page.tsx` computes the stat from `openIssues` but the status overview counts all issues | One definition of “open”, shared by every summary number and label | **P1** | JP-AC-06 |
| JP-F07 | Navigation cleanup | `app-shell.tsx` still exposes “Design system” in the product nav; global Settings and project Settings both exist; project identity appears in the header, project card, star, and switcher | Remove `/dev/ui` from product nav; one Settings entry per context; one project identity block | **P2** | JP-AC-07 |
| JP-F08 | Timeline dependencies | Drag/resize, today line, month axis, arrows, and warnings exist; dependency creation remains in the detail panel | Either add drag-to-link from a bar handle or record it as an explicit non-goal | **P2** | JP-AC-08 |
| JP-F09 | Empty states and activity | Empty states are broadly shared; a few rely on page-level actions. “Recent activity” on Summary reads notifications, not issue events | Every empty state owns one action; activity comes from issue events or is labeled as notifications | **P2** | JP-AC-09 |
| JP-F10 | Date localization | Date inputs use the browser `type="date"` format; display formatting follows the locale in some places but not everywhere | Dates follow the user locale in read and edit modes; Japanese samples do not clip | **P2** | JP-AC-08 |
| JP-F11 | Project shell coverage | `ProjectShell` wraps `/p/[key]`, but `/browse/[issueKey]` sits outside it | Full issue pages keep the project frame and section nav | **P0** | JP-AC-02 |

## 4. Functional gaps

The priority column follows `docs/future-features.md`. “Current” is code-level, not the older
matrix wording.

| ID | Capability | Current state | Gap | Priority |
|---|---|---|---|---|
| JP-C01 | Custom fields and field schemes | Project fields, values, settings, required validation, list columns, and text search are shipped; no global schemes or field-level security | Remaining: custom-field query filters and Jira import mapping | **P0** |
| JP-C02 | Issue types and schemes | Project issue types with a stable base type, settings, create picker, and hierarchy rules | Remaining: global type schemes and per-type screens | **P0** |
| JP-C03 | Jira Cloud importer | CLI/admin-config Jira import: discovery, mapping, issues, hierarchy, sprints, labels/components/versions, supported custom fields, worklogs, comments, links, aliases, attachments, dry run, cancellation, idempotent rerun | Per-field mapping UI, issue history/watchers, 100k-issue proof, Jira Server/DC | **P0** |
| JP-C04 | Components, versions, releases | Components/versions, issue fields, release toggle, and the `/releases` hub with progress | Cross-project releases, capacity, baselines | **P1** |
| JP-C05 | Worklogs and time tracking | Worklogs, totals, remaining estimate, and the project time report | Auto-adjust remaining estimate and cross-project time reports | **P1** |
| JP-C06 | Board configuration | Epic/assignee/priority swimlanes, WIP limits, quick filters, per-column create, and per-user saved views with column visibility | Shared/reorderable views, column-to-status mapping, per-view card fields | **P1** |
| JP-C07 | Agile reports | Sprint velocity, burndown, and 30-day created-versus-resolved flow | Richer charts, reopen-aware reports, cross-project reporting | **P1** |
| JP-C08 | Shared filters and subscriptions | Shared filters can be subscribed by project members with UTC hour/weekday scheduling | Timezone-aware schedules, sidebar pinning, schedule UI beyond the list row | **P1** |
| JP-C09 | Query language parity | Query DSL with `ORDER BY`, custom-field `field:key=value`, and JQL-like fields | Richer operators, timezone schedules, clearer discoverability | **P1** |
| JP-C10 | Automation | Creation, status-change, and comment triggers; all/any conditions for type, priority, label, component, sprint, status, and custom fields; preview and run history | Scheduled/field triggers, nested groups, comment/webhook actions, retention | **P1** |
| JP-C11 | Groups, roles, issue security | Permission matrix, custom roles with extra actions, issue security levels, default level, access review, project group grants | Space scheme UI, role hierarchy, field-level security | **P1** |
| JP-C12 | Public API and webhooks | Scoped bearer tokens, attachments/delete, bulk/idempotency, DB rate limits, OpenAPI, signed webhooks, SSRF checks, replay | OAuth apps, SDKs, distributed queue/lease, virus scanning | **P1** |
| JP-C13 | Dashboards | Persisted per-user widgets plus the project rollup | Reordering, shared dashboards, gadget filters, charts | **P1** |
| JP-C14 | Notification completion | Coalesced instant email, 12-hour digest, signed unsubscribe, and mention preferences | Per-event digest schedules | **P2** |
| JP-C15 | CSV import/export | Project CSV export/import; invalid rows abort with row-level error details | Downloadable error report UI and partial import | **P2** |
| JP-C16 | Roadmap capacity and baselines | Timeline links, drag/resize, unscheduled section | Capacity, baselines, cross-project roadmap | **P2** |
| JP-C17 | Documentation parity | Pages, versions, templates, comments, export | Page diff, inline comments, per-space templates | **P2** |
| JP-C18 | Enterprise | Local accounts, TOTP, and admin audit log | OIDC/SAML, SCIM, data residency | **P3** |
| JP-C19 | AI assistance | None | Opt-in summaries/search after a privacy ADR | **Later** |

## 5. UI foundation gaps

Measured on `develop`:

- **557** raw `className="btn|input|badge|card|field|..."` usages across **47** TSX files.
- `apps/web/src/app/globals.css` still defines roughly **700** selectors; it is the de facto second
  component layer.
- Existing `@app/ui` primitives: Avatar, Badge, Button, Card, Command, Dialog, DropdownMenu,
  EmptyState, Field, IconButton, Input/Select/Textarea, Kbd, PageHeader, Skeleton, Tooltip.
- Missing exported primitives: Checkbox, RadioGroup, Switch, Tabs, Toast, Alert/Banner, Progress,
  Table, Popover, Sheet/Drawer, ScrollArea, Separator, Calendar/DatePicker.
- Checkbox/radio exist only inside `DropdownMenu`; they are not standalone form controls.

Rule for migration: port the missing shadcn-style primitive into `@app/ui`, map it to
`packages/ui/src/tokens.css` and `theme.css`, add it to `/dev/ui`, then migrate only the files in
the current slice. Do not create a parallel `--primary` / `--background` token set.

## 6. Program and slice order

### Increment 1 — Flow finish + UI foundation (recommended next)

1. **Slice 1:** Create entry and issue continuity (JP-F01, JP-F02, JP-F11).
2. **Slice 2:** Issue fields and summary counts (JP-F03, JP-F06).
3. **Slice 3:** List, board, and backlog surfaces (JP-F04, JP-F05), adding the primitives those
   screens need.
4. **Slice 4:** Navigation, timeline, empty states, activity, and date localization (JP-F07–JP-F10).

Each slice is PR-sized and ends with the checks in the `jira-parity` skill.

### Increment 2 — P0 data model

Custom fields (JP-C01) and issue types (JP-C02). These change the schema, every issue surface, and
import mapping, so they need a written spec before code.

### Increment 3 — P1 daily work

Worklogs (JP-C05), board configuration (JP-C06), agile reports (JP-C07), filter subscriptions
(JP-C08), CSV (JP-C15), and release depth (JP-C04).

### Increment 4 — P1 platform

Automation (JP-C10), groups/security (JP-C11), public API (JP-C12), dashboards (JP-C13), and
notification completion (JP-C14).

### Increment 5 — P2/P3

Roadmap capacity (JP-C16), documentation parity (JP-C17), enterprise (JP-C18), and AI (JP-C19).

The Jira Cloud importer (JP-C03) is CLI-first; deferred depth is in `docs/deferred.md`; it is not a
prerequisite for flow parity.

## 7. Decisions needed before implementation

1. **Configuration depth.** Do we copy Jira custom fields and issue-type schemes, or keep the calmer
   fixed model and add only the minimum? This is the largest scope decision.
2. **Estimate label.** Keep “Estimate”, rename to “Story points”, or make it project-configurable.
3. **Release scope.** Components/versions only, or a release hub with progress and assignment.
4. **Reports scope.** Burndown, velocity, and sprint report only, or dashboards too.
5. **Automation scope.** A small safe rule set or full Jira-style conditions/post-functions.
6. **API scope.** Read-only REST subset first, or write API plus webhooks in one epic.
7. **Migration strategy.** File-by-file shadcn migration inside slices (recommended) or a separate
   refactor branch that will conflict with functional work.
8. **Custom-field migration.** How existing fixed fields map to custom fields, and how imports map
   Jira fields without silent loss.

## 8. Evidence map

Routes: `apps/web/src/app/(app)/p/[key]/{page,list,board,backlog,timeline}/`,
`apps/web/src/app/(app)/browse/[issueKey]/`, `apps/web/src/app/(app)/page.tsx`.

Routers: `apps/web/src/server/routers/{issues,sprints,projects,filters,workflows,notifications}.ts`.

Core: `packages/core/src/{issues,sprints,filters,workflows,gantt,components}.ts`.

UI: `packages/ui/src/components/`, `packages/ui/src/{tokens,theme}.css`,
`apps/web/src/app/globals.css`, `apps/web/src/components/{app-shell,project-shell}.tsx`.

Tests: `e2e/{sprint1,sprint5,sprint9,mock,attachments}.spec.ts`; no dedicated Jira-flow e2e yet.

## 9. Implementation log

### 2026-12-04 — Slice 1

- **JP-F01 fixed:** header Create and `c` open `NewIssueDialog` directly. The active project is
  preselected; non-project pages show a project picker inside the dialog. A created issue opens in
  the project List panel.
- **JP-F02 fixed:** panel links carry `?from=` and `returnTo=`; `/browse/KEY` renders inside
  `ProjectShell`; the crumb returns to the originating view.
- **JP-F11 fixed:** the full issue page keeps the project frame.
- **List continuity:** the list accepts `?query=` and `?issue=`, so the return target restores the
  filter and the selected issue. Board, Backlog, and Timeline accept `?issue=` and restore the
  selected issue; their quick filters remain local (recorded in `docs/limitations.md`).
- **Tests:** `e2e/mock.spec.ts` covers global create, `c`, full-page continuity, project frame, and
  return to the originating list.
- **Still open for Increment 1:** issue fields and shared properties (JP-F03), list row popovers
  (JP-F04), board/backlog card polish (JP-F05), summary counts (JP-F06), navigation cleanup
  (JP-F07), timeline dependencies/dates (JP-F08), empty states/activity (JP-F09).

### 2026-12-04 — Slice 2

- **JP-F03 fixed:** panel and full page use one `IssueProperties` component. It renders Assignee,
  Reporter, Priority, Parent, Estimate, Start/Due, Sprint, Component, Fix version, Affects version,
  Created, and Updated. “Title” is now “Summary” in the create dialog, list header, panel, and full
  page. Estimate stays “Estimate” for this increment.
- **JP-F06 fixed:** `isOpenIssue` is the single open definition in `packages/core`. The summary stat,
  priority, type, and workload cards label the open set; the status overview labels all issues.
- **Tests:** core unit test for `isOpenIssue`; mock E2E asserts the Summary label, shared fields,
  project frame, and summary set labels.
- **Still open for Increment 1:** list row popovers (JP-F04), board/backlog card polish (JP-F05),
  navigation cleanup (JP-F07), timeline dependencies/dates (JP-F08), empty states/activity (JP-F09).

### 2026-12-04 — Slice 3

- **JP-F04 fixed:** list rows use menu-based status, assignee, and priority cells. Status fetches the
  allowed transitions when opened, assignee uses an avatar picker, and priority uses a mark picker.
  Failed saves revert because the row reads server state and show a `Toast`.
- **JP-F05 fixed:** board cards use a priority mark and avatar only (no “Unassigned” text); backlog
  rows use one status badge, avatar slot, estimate slot, and a sprint menu. Native row selects are
  gone.
- **UI foundation:** added `Toast` to `@app/ui` and the `/dev/ui` gallery; added shared
  `issue-inline-fields` primitives. Removed the unused `.inline-select` and `.backlog-move` CSS.
  Board cards no longer shrink in a full column.
- **Tests:** mock E2E asserts no native row select, opens all three list menus, checks the board has
  no “Unassigned” text, and checks the backlog has no native row select.
- **Still open for Increment 1:** navigation cleanup (JP-F07), timeline dependencies/dates
  (JP-F08), empty states/activity (JP-F09).

### 2026-12-04 — Slice 4 (Increment 1 complete)

- **JP-F07 fixed:** removed the duplicate global Settings entry (it lives in the account menu),
  removed `/dev/ui` from the sidebar, command palette, and account menu (URL-only), and replaced
  the duplicate project card + select with one identity block plus a switcher menu.
- **JP-F08 settled:** the month axis includes the current month and the today line is labeled. The
  trailing month/week/quarter units are clamped to the window and the Today label is offset so it
  does not cover the current month label. Native `<input type="date">` follows the browser locale;
  read dates use the app locale. Drag-to-link dependency creation is recorded as a v1 non-goal;
  links are created from the issue detail panel.
- **JP-F09 fixed:** list, notifications, timeline, and board-column empty states each own one
  action. The Summary “Recent activity” panel is relabeled “Recent notifications” because it reads
  notifications, not issue events.
- **Increment 1 is complete.** Increment 2 (custom fields and issue types) starts with a written
  spec because it changes the schema and every issue surface.

### 2026-12-04 — Increment 2 Slice A

- Added issue-type, field, value, and project-event tables; migrated `issues.issue_type_id` with a
  seeded/backfilled forward-only migration.
- Added core CRUD/validation/authz and integrated issue create/update values.
- Added 10 integration tests; local migration verified with zero untyped issues.
- UI and routers remain for the next slices.

### 2026-12-04 — Increment 2 Slice B

- Added issue-type and field tRPC procedures (list/create/update/archive/reorder).
- Added project settings pages and navigation for issue types and custom fields.
- Added the `Checkbox` primitive; fixed `Field`/`DialogHeader` to stop inheriting the legacy
  12-column `.grid` class.
- Required-field controls were temporarily disabled until the issue forms collected custom fields;
  Slice C enabled them.
- Mock E2E covers creating a type and a select field.

### 2026-12-04 — Increment 2 Slice C

- Issue detail now carries the resolved type and custom-field values.
- Issue create/update procedures accept type ids and field values.
- Create dialog uses project issue types, renders required custom fields, validates them, and
  submits values; optional fields live under More.
- Shared properties render and edit custom fields in the panel and full page.
- Enabled Required in settings; List quick-add falls back to the full dialog when required fields
  exist.
- Mock E2E covers required validation and detail rendering.

### 2026-12-04 — Increment 2 Slice D

- List rows batch-load custom-field values and can show them as columns from the Fields menu.
- Text/textarea/url values are included in issue search text on create/update and reindex.
- Added a search integration test and an E2E custom-column assertion.
- Increment 2 is complete for the product surface; custom-field query filters, Jira import mapping,
  and seed fixtures remain follow-ups.

### 2026-12-04 — Increment 3 complete

- **Worklogs:** schema, core CRUD/authz/events, issue detail/full-page time card, totals,
  add/edit/delete.
- **Board config:** persisted assignee/priority swimlanes with toolbar selector and grouped columns.
- **Reports:** `/p/[key]/reports` with sprint velocity and burndown from daily snapshots.
- **Subscriptions:** saved-filter daily/weekly email subscriptions, owner-only, worker digest tick
  and `app digests:send`.
- **CSV:** project issue export and all-or-nothing import with core and custom fields.
- Migrations `0012`–`0014` applied locally; core and mock E2E coverage added.
- See `docs/jira-parity/increment-3-functional-depth.md` for limits and follow-ups.

### 2026-12-04 — Increment 4 complete

- **Notifications:** worker digest pass for 12-hour-old pending rows, signed one-click unsubscribe,
  and digest/unsubscribe templates in English and Japanese.
- **Dashboard:** `/dashboards` with visible-project rollup, open-issue totals, and last activity.
- **Groups:** `groups`, `group_members`, and `group_resource_roles`; instance-admin UI at
  `/admin/groups`; project/space visibility and authorization include group grants.
- **API:** `api_tokens` with hashed personal bearer tokens, profile management, and read-only
  `/api/v1/projects` plus `/api/v1/issues` endpoints.
- Migrations `0015`–`0016`; core integration tests and a mock E2E surface cover groups, tokens, and
  the dashboard.
- See `docs/jira-parity/increment-4-collaboration-and-platform.md` for limits and follow-ups.

### 2026-12-04 — Increment 5 complete

- **Automation:** new `automation_rules` table and project settings page. Admins can define
  creation-time rules with issue-type and priority conditions and assign/priority/status/notify
  actions.
- Rules run in the issue creation transaction; applied rule IDs and the final status are recorded in
  the `issue_created` event. Unreachable status actions are skipped safely.
- Core integration tests cover admin-only CRUD and execution. Mock E2E covers creating a rule and
  seeing it change a newly created issue.
- Migration `0017`; see `docs/jira-parity/increment-5-automation.md` for scope and follow-ups.

### 2026-12-04 — Increment 6 complete

- Automation triggers now cover issue creation, status changes, and comments.
- Compound all/any conditions support issue type, priority, label, component, sprint, status, and
  custom fields.
- Added read-only preview, run audit history, and skipped-action reasons.
- Migration `0018`; core integration tests and mock E2E updated.
- See `docs/jira-parity/increment-6-automation-depth.md`.

### 2026-12-04 — Increment 7 complete

- Projects have a configurable viewer/editor permission matrix; admins retain all admin actions.
- Issue security levels with user/group membership are enforced across lists, detail, search,
  comments, worklogs, transitions, notifications, and the read-only API.
- Added `/p/[key]/settings/permissions`, `/p/[key]/settings/security`, and
  `/p/[key]/settings/access`.
- Project admins can grant existing groups project roles.
- Migration `0019`; core authorization/security integration tests and mock E2E added.
- See `docs/jira-parity/increment-7-issue-security-and-permissions.md`.

### 2026-12-04 — Increment 8 complete

- Write API: create/update issues, comments, transitions, project metadata, and custom fields.
- Stable `{ error: { code, message, reason } }` envelopes and rate-limit headers.
- OpenAPI 3.0 document at `/api/v1/openapi`.
- Mock E2E covers token creation, create/update/comment/transition, metadata, 401, and 404.
- See `docs/jira-parity/increment-8-write-api-and-openapi.md`.

### 2026-12-04 — Increments 9–13 complete

- **9 Webhooks:** signed deliveries, retry/backoff, one-time secrets, rotation, delivery log, and
  automatic disabling after repeated failures.
- **10 API hardening:** DB rate limits, idempotency keys, attachment upload/download, and bulk issue
  operations.
- **11 Dashboards:** persisted per-user assigned/recent/project/sprint widgets.
- **12 Agile depth:** epic swimlanes, per-user saved board views with hidden columns, and
  created-versus-resolved reporting.
- **13 Query/filter depth:** `field:key=value` custom-field filters, shared-filter subscriptions,
  and UTC hour/weekday delivery scheduling.
- Migrations `0020`–`0024`; core integration tests and mock E2E updated.

### 2026-12-04 — Increment 14 complete (CLI-first)

- Jira Cloud discover/dry run and commit importer with project/status/type/user mapping.
- Issues, epic/story/subtask hierarchy, sprints, labels, components, versions, comments, links,
  aliases, attachments, and external metadata.
- Double-run idempotency and sanitized Japanese fixture integration test.
- CLI: `app import:jira --config <file> [--dry-run] [--fixture <dir>]`.
- See `docs/jira-parity/increment-14-jira-cloud-importer.md`.

### 2026-12-05 — Increment 15 complete

- Supported Jira custom-field discovery/mapping (text/select/number/date/checkbox/multi-select/user).
- Worklog import with external idempotency.
- Run cancellation checks and `--resume <run-id>` idempotent reruns.
- Admin Jira config builder at `/admin/imports/jira`.
- Migration `0025` adds worklog external identity.
- See `docs/jira-parity/increment-15-jira-import-completion.md`.

### 2026-12-05 — Increments 16–23 shipped surface

- Custom project roles with extra permissions, default issue security, and space permission-scheme
  enforcement.
- Admin audit log with 365-day retention.
- Jira watcher import.
- Scoped API tokens, webhook SSRF checks/replay, attachment deletion.
- Shared board views and a project release hub.
- Remaining estimate and project time report.
- `ORDER BY` query support.
- Row-level CSV error details.
- See `docs/jira-parity/increment-16-23-enterprise-and-polish.md` for deferred depth.
