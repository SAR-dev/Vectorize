# Features

This is the implemented feature inventory. Planned work is separated so the document never implies
that a stub or a cut-line item is available.

**Status legend:** **Available** means implemented and covered by tests. **Partial** means a usable
path exists but a planned extension is missing. **Planned** means the plan describes it but the
shipped build does not provide it.

Jira parity: current gaps, program order, and testable slices are in
[`jira-parity/gap-analysis.md`](jira-parity/gap-analysis.md) and
[`jira-parity/acceptance-criteria.md`](jira-parity/acceptance-criteria.md). Explicitly deferred
enterprise, importer, platform, agile, query, CSV, knowledge, operations, and AI work is consolidated
in [`deferred.md`](deferred.md).

## Product

Vectorize combines issue tracking and a wiki for teams of roughly 10–50 people. Projects contain
issues with list, board, and backlog views; spaces contain hierarchical pages. The UI is calm,
document-first, keyboard-first, token-driven, and available in English and Japanese. There is one light theme; dark mode was removed in tokens v1.4.

## Accounts and access

| Feature | Status | Notes |
|---|---|---|
| Passwordless magic link and six-digit code | Available | Scanner-safe GET; POST consumes the token |
| Hashed sessions and `__Host-sid` cookie | Available | Sign out current session or all sessions |
| Two-factor authentication | Available | TOTP authenticator apps; enrollment at `/settings/profile`; replay-protected codes; pending sessions cannot access the app |
| Invited/active/deactivated users | Available | Instance admin invites by email; first successful sign-in activates the account. No self-registration. |
| Project and space roles | Available | Viewer, editor, admin; project admins manage members at `/p/[key]/settings/members` |
| Group access grants | Available | Instance admins create groups at `/admin/groups`; project admins grant project roles at `/p/[key]/settings/access` |
| Custom roles | Available | Project roles combine a base role with extra action permissions and member assignment at `/p/[key]/settings/roles` |
| Audit log | Available | `/admin/audit` records role, permission, security, webhook, and API-token changes with 365-day retention |
| Permission schemes | Available | Project admins configure viewer/editor actions at `/p/[key]/settings/permissions`; admins retain all admin actions |
| Issue security levels | Available | Per-project levels with user/group membership; enforced across lists, detail, search, comments, worklogs, notifications, and the API |
| Components and versions | Available | Project components, fix/affects versions, release progress at `/p/[key]/settings/fields` |
| Default access per resource | Available | Private, everyone can view, everyone can edit |
| Instance admins | Available | Admin everywhere, including private resources |
| Last-admin protection | Available | Cannot remove or demote the last project/space admin |
| Archived resources are read-only | Available | Admins can restore |
| Public landing page | Available | Product tour, four-view demo, Japanese/search proof, Confluence migration path, and sign-in CTA; signed-in visitors go to the workspace |
| Installable PWA | Available | Web manifest, maskable icons, standalone display, service worker, and offline fallback; authenticated pages are never cached |
| Interface locale | Available | English and Japanese catalogs |

## Projects and issues

| Feature | Status | Notes |
|---|---|---|
| Create project with key and workflow template | Available | Simple, Scrum, and Kanban templates |
| Project key suggest/validation | Available | 2–10 uppercase letters/digits; reserved keys blocked |
| Issue create/edit with rich text | Available | Summary, description, type, status, assignee, priority, estimate, dates, sprint, labels |
| Issue detail fields | Available | Shared panel/full-page properties: reporter, parent, component, fix/affects version, created/updated in the user locale |
| Global create issue | Available | Header button and `c` open the dialog with the current project; non-project pages show a project picker |
| Custom fields and issue types | Available | Project settings, create/detail values, required fields, list columns, text search, and `field:key=value` query filters. Jira import mapping remains a follow-up. Spec: [`jira-parity/increment-2-custom-fields-and-issue-types.md`](jira-parity/increment-2-custom-fields-and-issue-types.md) |
| Full issue page | Available | Keeps the project shell; the breadcrumb returns to the originating view |
| Issue hierarchy | Available | Epic → story/task/bug → subtask, max depth three |
| Workflow editor | Available | Statuses, categories, initial status, transitions |
| Sprints | Available | Create/start/complete, backlog assignment, daily snapshots |
| Labels | Available | Create/edit/delete, per-project uniqueness |
| Issue links | Available | Blocks, relates, duplicates; blocked indicator support |
| Comments | Available | One-level replies, edit, soft delete, activity feed |
| Watchers and notifications | Available | Auto-watch on create/assign/comment; manual watch/unwatch |
| Saved filters | Available | Personal saved queries; opt-in project sharing |
| Worklogs / time tracking | Available | Per-issue entries, totals, add/edit/delete, author/admin rights; remaining estimate field and project time report |
| Releases | Available | `/p/[key]/releases` shows version progress and release/unrelease actions |
| Shared board views | Available | Saved views can be shared with the project alongside personal views |
| Board swimlanes | Available | Project default for assignee, priority, or epic swimlanes; per-user saved views can override swimlane and column visibility |
| Sprint reports | Available | Velocity, burndown, and 30-day created-versus-resolved flow at `/p/[key]/reports` |
| Filter subscriptions | Available | Daily or weekly email digest of a saved filter; project members can subscribe to shared filters; UTC hour/weekday scheduling |
| Issue CSV import/export | Available | Project export and all-or-nothing import with core and custom fields |
| Issue trash | Available | Soft delete, restore, admin permanent delete, 30-day purge |
| Bulk actions | Available | Status, assignee, priority, delete |
| SSE live updates | Available | Issue and issue-comment mutations over `/api/events` |

### Issue views

| View | Status | What it shows |
|---|---|---|
| List | Available | Virtualized table, sorting, grouping, menu-based status/assignee/priority editing, bulk actions, filters, detail panel |
| Board | Available | Status columns, drag and drop, live updates, rank pagination, WIP limits, hidden columns, avatar-only cards |
| Backlog | Available | Sprint sections, rank ordering, sprint menu, start/complete sprint, rank pagination |
| Timeline / Gantt | Available | Zoom (day/week/month/quarter), today line, weekend shading, synced pane, unscheduled list, drag/resize, dependency arrows, conflict warnings, and row windowing above 200 rows. Dependency creation is in the issue detail panel; drag-to-link is a v1 non-goal. The 500-bar large-seed benchmark is still open. |

### Query language

Issue filters support free text and field operators `:`, `!=`, `>`, `>=`, `<`, `<=` over:

```text
status, type, priority, assignee, reporter, label, sprint, parent, epic,
created, updated, due, start, resolved, key, project, field, is
```

`is:` supports open, done, overdue, unassigned, and blocked. `field:key=value` filters a custom
field by its project key; arrays match an element. Queries are parsed in `packages/core/src/query`
and compiled to parameterized SQL.

## Spaces and pages

| Feature | Status | Notes |
|---|---|---|
| Space create/list/settings | Available | Key, name, description, default access, archive |
| Space members | Available | Role changes and removal; last-admin protection |
| Hierarchical page tree | Available | Drag reparent/reorder, indent/outdent, cycle prevention, cross-space subtree move |
| Page view/edit | Available | Inline title, rich editor, autosave, conflict banner, reading-width toggle |
| Page versions | Available | Idle/leave/restore snapshots, history, read-only preview, restore |
| Page trash | Available | Subtree soft delete, admin restore, permanent delete |
| Built-in templates | Available | Blank, meeting notes, decision record, project brief |
| Page comments | Available | One-level replies, resolve/unresolve, author/admin delete |
| Right rail | Available | Heading outline, access-filtered backlinks, comments, attachments |
| Page watch/unwatch | Available | Creators auto-watch; snapshots notify watchers in-app |
| Page attachments | Available | Upload, image thumbnails, in-app preview, access-checked download |
| Markdown export | Available | Single page |
| Space ZIP export | Available | `manifest.json`, page Markdown, attachments |
| PDF | Available | Print stylesheet; use the browser print dialog |
| Per-space templates | Planned (cut-line) | Uses the `is_template` column later |
| Inline/anchored comments | Planned (cut-line) | Page-level threads are available |

## Search and navigation

| Feature | Status | Notes |
|---|---|---|
| CJK-aware full-text search | Available | NFKC, bigrams, phrase matching, one-character hint |
| English search | Available | Prefix matching, no stemming |
| Issue and page results | Available | Weighted ranking, snippets, highlights |
| Permission-filtered results | Available | Private projects/spaces never leak through results or counts |
| Filters | Available | Type, project, space, assignee, updated-after |
| Pagination | Available | Offset pagination without a total-count leak |
| Command palette | Available | `⌘/Ctrl+K`, live search, recent items, navigation |
| Issue-key jump | Available | Search result opens the issue detail panel |
| Search reindex | Available | `search:reindex`, idempotent |
| Daily digest email | Available | Unemailed rows older than 12 hours are delivered by the worker; per-event `digest` preference is honored |
| Saved-filter sharing | Available | Share/unshare a saved filter with project viewers |

## Notifications and email

| Feature | Status | Notes |
|---|---|---|
| In-app notification inbox | Available | Bell count, list, mark read, mark all read |
| Notification preferences | Available | Per event: in-app on/off, email instant/digest/off |
| Coalesced instant email | Available in code | Worker groups one issue's changes per minute |
| Page-edit notifications | Available | In-app and email follow the user's notification preferences |
| Digest email | Available | Worker sends pending notifications after a 12-hour window |
| Unsubscribe links | Available | Signed one-click link disables all email notifications; re-enable in Settings |

## Files and editor

| Feature | Status | Notes |
|---|---|---|
| Rich text editor | Available | Tiptap schema, headings, lists, quotes, code, tables, callouts, toggles |
| Mentions and references | Available as schema/extraction | Mention/reference trigger menus are a follow-up |
| Issue and page attachments | Available | Upload, image thumbnails, preview, download, range requests |
| Attachment previews | Available | In-app viewer for images, PDF, video, audio, and text/JSON/code up to 1 MB; Office/archive files download |
| Editor image/file insertion | Available | Uploads through `/api/files/upload` and inserts image/attachment nodes |
| Content-type sniffing and safe headers | Available | `nosniff`, CSP sandbox, UTF-8 filenames |
| Local storage | Available | `STORAGE_DRIVER=local` |
| S3 storage driver | Planned | Environment fields exist; implementation is a follow-up |
| Orphan cleanup | Available | `files:orphans` for local storage |
| 50k-word editor profile | Planned | Sprint 10 |

## Imports and administration

| Feature | Status | Notes |
|---|---|---|
| Admin imports page | Available | Run history, dry-run reports, warnings, live progress, cancel, and per-run CSV/JSON downloads |
| Atlassian HTTP client | Available | HTTPS, Basic auth, pagination, retries, timeout, cancellation, bounded concurrency |
| ADF conversion | Available | `adfToDoc` with Japanese fixtures and named macro placeholders |
| Confluence storage XHTML conversion | Available | `storageToDoc` allow-list for headings, lists, tables, tasks, links, macros, and images |
| Import run/items/secrets schema | Available | Run state, outcomes, encrypted credentials |
| Import CLI dry-run | Available | Confluence space/page discovery with run tracking, encrypted credentials, and sanitized fixtures |
| Import CLI commit | Partial | Spaces/page trees/bodies, comments, versions, attachments, image rewrites, space mapping, user overrides, and resume/cancel |
| Admin mapping builder | Available | Builds a non-secret config for dry run and commit |
| Import resume/cancel | Available | Cancelled/failed runs resume from external-ID checkpoints; admin cancel button |
| Confluence Cloud import | Available | Pages, comments, versions, attachments, labels, placeholders, and archived pages; commit is CLI-first |
| Placeholder users | Available | Created for imported authors; `/admin/users` merges them with a confirmation and full FK rewrite |
| Import version history | Available | Capped at the 50 most recent versions per page |
| Page labels → tags | Available | Confluence labels are stored in `pages.tags` and reconciled on rerun |
| Import attachments | Available | Current file downloaded to storage with external-ID idempotency; inline image/file references rewritten |
| Import reports | Available | Admin-only `imports.report`; CSV/JSON download from `/admin/imports` |
| Jira Cloud import | Available (CLI + admin config builder) | Project/status/type/user mapping, issues, hierarchy, sprints, labels/components/versions, supported custom fields, worklogs, watchers, comments, links, aliases, attachments, dry run, cancellation, and idempotent rerun. Per-field mapping UI, issue history, and the 100k proof are follow-ups. |
| Health endpoint | Available | `/api/healthz` |
| Design-system gallery | Available | `/dev/ui` |
| Screenshot script | Available | `pnpm screenshots` |

## Collaboration and platform

| Feature | Status | Notes |
|---|---|---|
| Cross-project dashboard | Available | `/dashboards` lists visible projects, open-issue totals, last activity, and persisted per-user widgets (assigned, recent, project open, sprint progress) |
| Groups | Available | Instance-admin groups with membership and project/space role grants at `/admin/groups` |
| Personal API tokens | Available | Create/revoke scoped `vz_…` tokens at `/settings/profile`; read-only tokens cannot write |
| REST API | Available | Bearer-token project/issue reads, issue create/update, comments, transitions, project metadata, attachments, bulk operations, idempotency keys, DB-backed rate limits, stable errors, and `/api/v1/openapi` |
| Webhooks | Available | Signed project-event delivery with retries, delivery log, rotation, and automatic failure disabling |
| Automation rules | Available | Project admins define creation, status-change, or comment rules with all/any conditions, assign/priority/status/notify actions, preview, and run history |

## Quality and operations

- Permissions are tested at the core-service layer for projects, spaces, pages, comments, files,
  search, and notifications.
- Japanese behavior is covered for editor content, search, comments, file names, and page titles.
  Long Japanese names are additionally checked for wrapping, clipping, and horizontal overflow at
  1440 and 390 (`e2e/japanese.spec.ts`), including the Japanese UI locale.
- Axe checks (`e2e/a11y.spec.ts`) cover every page group in the light theme: public pages, the
  workspace shell, all four issue views plus reports/releases/trash, project and space settings,
  administration, the page editor, and open dialogs (new project, new space, new issue, issue
  detail panel). No serious or critical violations are allowed.
- The command palette, dialogs, and issue/page editors are keyboard-accessible. `e2e/keyboard.spec.ts`
  walks the shell (skip link, tab order), command palette, focus trapping and restoration in dialogs,
  list rows, board cards, and form completion without a mouse.
- Migrations are forward-only.
- `pnpm licenses` checks dependency licenses.
- The four largest page components (issue list, page editor, timeline, board) are split into
  helper and presentational modules; `globals.css` stays within its 1000-line budget, enforced in CI
  by `pnpm design:legacy --max-lines 1000`.

## Explicitly not in v1

- Per-space templates, inline comments, page diff, and Markdown import.
- Custom named project roles, space permission schemes, and webhook automation actions.
- Image thumbnails and virus scanning.
- A realtime broker beyond PostgreSQL `LISTEN/NOTIFY`.
- Durable Vercel file storage and a deployed worker in production.
