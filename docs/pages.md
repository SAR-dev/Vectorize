# Pages and features to display

This is the page inventory for demos, screenshots, and manual QA. It describes what each page shows
and which implemented feature it demonstrates. Routes are relative to the web app.

## Page map

| Route | Page | Access | Primary purpose |
|---|---|---|---|
| `/landing` | Landing | Public | Product overview and sign-in entry point |
| `/login` | Sign in | Public | Request a magic link or six-digit code |
| `/login/verify` | Verify | Public | Confirm a scanner-safe link |
| `/` | Home | Signed in | Assigned open issues and entry points |
| `/projects` | Projects | Signed in | Project list and creation |
| `/p/[key]/list` | Issue list | Project viewer+ | Table, filters, bulk actions, detail panel |
| `/p/[key]/board` | Board | Project viewer+ | Status columns and drag-and-drop |
| `/p/[key]/backlog` | Backlog | Project viewer+ | Ranked backlog and sprints |
| `/p/[key]/timeline` | Timeline | Project viewer+ | Gantt bars, dependencies, drag/resize |
| `/p/[key]/settings/workflow` | Workflow settings | Project admin | Statuses and transitions |
| `/p/[key]/settings/members` | Project members | Project admin | Add, change role, remove |
| `/p/[key]/trash` | Project trash | Project admin | Restore or permanently delete issues |
| `/spaces` | Spaces | Signed in | Space list and creation |
| `/s/[key]` | Space home | Space viewer+ | Page tree and templates |
| `/s/[key]/settings` | Space settings | Space admin | Name, access, members, archive |
| `/s/[key]/[pageId]` | Page view | Space viewer+ | Rich page, outline, comments, files |
| `/search` | Search | Signed in | Issues and pages with filters |
| `/notifications` | Notifications | Signed in | Inbox and read state |
| `/settings/profile` | Profile | Signed in | Locale, notification preferences, sessions |
| `/dev/ui` | Design system | Signed in/dev | Tokens, controls, primitives |
| `/admin/imports` | Imports | Instance admin | Confluence run history and progress |
| `/admin/imports/confluence` | Mapping builder | Instance admin | Build a safe CLI import config |
| `/admin/users` | Users | Instance admin | Placeholder merge and active members |

## Page details

### `/landing`

**Display**

- Public product overview with the Sky Blue accent.
- Layered product preview with board, issue, page, and search surfaces.
- Four-view product demo with keyboard-operable tabs.
- Document-first, search, Confluence migration, bilingual, and principles sections.
- Sign-in CTA in the nav, hero, and final band.
- No app shell; signed-in users are redirected to `/`.

**Features to show:** public entry point, bilingual copy, product positioning, sign-in handoff.

### `/login` and `/login/verify`

**Display**

- Email request form and the generic “if this address can sign in” confirmation.
- Six-digit code form.
- Verify page that shows “Sign in as …” and consumes the token only on POST.
- No third-party assets; `Referrer-Policy: no-referrer`.

**Features to show:** passwordless auth, scanner safety, expiry, lockout after repeated codes,
Japanese/English catalogs, light/dark tokens.

### `/` Home

**Display**

- Search CTA and a “try a Japanese search” shortcut.
- Knowledge/spaces CTA and token-gallery link.
- “My open issues”: up to five assigned, not-done issues across visible projects, with key, status,
  and priority. Links open the issue detail panel.
- Feature cards for issue views, knowledge, and migration.

**Features to show:** cross-project assigned work, search entry point, permission-filtered results.

### `/projects`

**Display**

- Project cards with key, name, description, and default access.
- Empty state and sign-in prompt.
- New project dialog: name, key suggestion/validation, workflow template, access.

**Features to show:** project creation, key rules, private/viewer/editor defaults, workflow choice.

### `/p/[key]/list` — Issue list

**Display**

- Project header with view switcher.
- Filter/query bar, saved filters, sort, grouping, density controls.
- Virtualized issue table with type, key, title, labels, status, assignee, priority, estimate, and
  due date.
- Row selection and bulk actions: status, assignee, priority, delete.
- Issue detail panel with fields, description editor, comments, activity, links, watchers, and
  attachments.
- Create-issue dialog.
- Deep link: `/p/[key]/list?issue=<id>` opens a specific issue.

**Features to show:** query language, sorting/grouping, inline edit, bulk actions, comments,
attachments, watchers, issue links, version-conflict handling, Japanese titles.

### `/p/[key]/board` — Board

**Display**

- Status columns with issue cards.
- Drag cards between columns.
- Live updates over SSE when another session changes an issue.
- Create issue and open detail from a card.

**Features to show:** dnd-kit dragging, workflow transitions, realtime collaboration.

### `/p/[key]/backlog` — Backlog

**Display**

- Ranked backlog and sprint sections.
- Assign issues to sprints, reorder, start/complete sprint.
- Burndown data source from sprint snapshots.

**Features to show:** shared issue rank, sprint lifecycle, backlog ordering.

### `/p/[key]/timeline` — Timeline/Gantt

**Display**

- Zoom controls for day, week, month, and quarter.
- Today line, weekend shading, and a synced issue label pane.
- Scheduled bars, milestones, epic spans, and an unscheduled group.
- Drag to move, resize either edge, or drag an unscheduled issue onto the chart.
- Dependency arrows with conflict warnings.
- Row windowing above 200 rows; narrow screens show a list-view fallback.

**Features to show:** deterministic `layoutGantt`, date editing, dependency conflicts, large-project
windowing. See [plan/08a §8a.9](plan/08a-ui-layouts.md) and the 500-bar benchmark note in
[the Sprint 9 retro](retro/sprint-9.md).

### `/p/[key]/settings/members`

**Display**

- Add a member by active account email with viewer/editor/admin role.
- Member list with inline role changes and removal.
- Last-admin protection: a project always keeps at least one explicit admin.

**Features to show:** project-scoped roles, `manage_members`, last-admin guard.

### `/p/[key]/settings/workflow`

**Display**

- Status list with category, color, position, and initial flag.
- Transition editor.
- Workflow template context.

**Features to show:** configurable workflow, guardrails for invalid transitions, admin-only access.

### `/p/[key]/trash`

**Display**

- Soft-deleted issues with deletion date and parent context.
- Restore and permanent delete actions.
- Empty state when trash is clear.

**Features to show:** 30-day restore window, admin permanent delete, permission checks.

### `/spaces`

**Display**

- Space cards with key, name, description, and default access.
- New-space dialog with key suggestion and private/viewer/editor access.
- Empty and sign-in states.

**Features to show:** space creation, default roles, private-space visibility.

### `/s/[key]` — Space home

**Display**

- Page tree with nested pages, drag reparent/reorder, indent/outdent, and cycle prevention.
- Template picker and “New page” action.
- “Export zip” link.
- Trash toggle for admins with restore and permanent delete.
- Settings link for admins.

**Features to show:** page hierarchy, tree keyboard buttons, templates, subtree moves, ZIP export,
trash lifecycle.

### `/s/[key]/settings` — Space settings

**Display**

- Name, description, default access.
- Member list with viewer/editor/admin roles and removal.
- Archive/unarchive.
- Archived spaces are read-only and disable the edit form.

**Features to show:** access control, last-admin protection, archive behavior.

### `/s/[key]/[pageId]` — Page view

**Display**

- Inline large title and last-edited context.
- Rich editor with autosave, conflict banner with Overwrite/Reload, reading-width toggle.
- Watch/unwatch, history, snapshot, Markdown export, delete.
- Version history with read-only preview and restore.
- Right rail: heading outline, access-filtered backlinks, attachments, page comments.
- Editor image/file upload; attachment files download through the access-checked route.
- Page comments with one-level replies and resolve/unresolve.

**Features to show:** document-first editing, versioning, comments, backlinks, files, Japanese text,
print stylesheet/PDF.

### `/search`

**Display**

- Query input with 150 ms debounce.
- Filters: all/issues/pages, project, space, assignee, updated-after.
- Result rows with type badge, issue key, title, highlighted snippet, container, and date.
- Previous/Next pagination without a visible total count.
- One-character Japanese hint.
- Empty, loading, and error states.

**Features to show:** CJK bigram search, Latin prefixes, issue-key lookup, permission filtering,
snippets, accessible result links.

### `/notifications`

**Display**

- Inbox with unread styling.
- Issue key/project or page title links.
- Mark read and mark all read.
- Empty state.

**Features to show:** notification delivery, page-edit notifications, preference-filtered in-app
list.

### `/settings/profile`

**Display**

- Locale selector.
- Per-event notification preferences: in-app checkbox and email instant/digest/off.
- Two-factor authentication with an authenticator app: manual setup key, `otpauth://` link,
  enable/disable with a current code.
- Active sessions with current-session marker, revoke, and sign out everywhere.

**Features to show:** Japanese locale, notification control, TOTP two-factor, session security.

### `/dev/ui`

**Display**

- Neutral and accent token ramps.
- Semantic roles, typography scale.
- Buttons, badges, fields, primitives, lists, empty states.
- Light/dark themes.

**Features to show:** token contract, shared primitives, accessible component states.

### `/admin/imports/confluence`

**Display**

- Confluence base URL and source space keys.
- Editable target space keys.
- Version-history toggle.
- User overrides as `account ID → email` JSON.
- Generated non-secret CLI config with copy/download.
- Reminder to run a dry run before commit.

**Features to show:** mapping without storing credentials in the browser config.

### `/admin/users`

**Display**

- Invite form: email, optional name, instance-admin toggle; sends an invitation email.
- Pending invitations with a Revoke action.
- Placeholder users created by imports.
- Active real users eligible as merge targets.
- Per-placeholder target selector and Merge action.
- Merge repoints all content references and folds memberships.

**Features to show:** invite-only sign-up, pending invitations, placeholder accounts, safe merge,
admin-only access.

### `/admin/imports`

**Display**

- Import-run history for instance admins.
- Status, source, dry-run flag, timestamps, discovered spaces, page counts, warnings, and errors.
- Live refresh when an `import` progress event arrives over SSE.
- Cancel button for queued/running runs.
- Report CSV and Report JSON downloads (run metadata plus `import_items`).
- Empty state with the CLI dry-run command.

**Features to show:** Confluence discovery, run tracking, warnings, live progress, admin-only
reports. The mapping builder is available; the commit run remains CLI-first.

## APIs that support pages

| Route | Purpose |
|---|---|
| `/api/trpc/[trpc]` | All typed application operations |
| `/api/events` | SSE project events |
| `/api/files/upload` | Multipart upload for issues/pages |
| `/api/files/[id]` | Access-checked download/preview with ranges |
| `/api/spaces/[key]/export` | ZIP export with `manifest.json`, Markdown, attachments |
| `/api/healthz` | Health check |

## Screenshot set

`pnpm screenshots` writes these files under `screenshots/`:

| File | Page |
|---|---|
| `00-landing.png` | Public landing page |
| `00b-landing-mobile.png` | Landing page at 390 px |
| `01-home.png` | Home with assigned issues and search CTA |
| `02-projects.png` | Projects |
| `03-project-list.png` | Issue list |
| `04-issue-detail.png` | Issue detail panel |
| `05-board.png` | Board |
| `06-backlog.png` | Backlog |
| `07-spaces.png` | Spaces |
| `08-space-home.png` | Space home and page tree |
| `09-page-japanese.png` | Japanese page with rail |
| `10-search-japanese.png` | Japanese search results |
| `11-notifications.png` | Notification inbox |
| `12-profile.png` | Profile and notification preferences |
| `13-design-system.png` | Design-system gallery |
| `14-project-list-mobile.png` | Mobile issue list |
| `06b-timeline.png` | Project timeline |
| `15-admin-imports.png` | Admin import run history |
| `16-admin-users.png` | Admin users and placeholder merge |
| `17-admin-confluence-mapping.png` | Confluence mapping config builder |
| `18-project-list-dark.png` | Dark theme project list |

`pnpm screenshots:seed` seeds first. `SCREENSHOT_SKIP_SEED=1` skips seeding,
`SCREENSHOT_THEME=dark` captures dark mode, and `SCREENSHOT_BASE_URL` points at an already-running
app.

## Demo sequence

1. Open the public landing page, then sign in with the magic link/code and show the scanner-safe verify page.
2. Create a project, then an issue with Japanese text.
3. Show list filters, inline edits, bulk actions, and the detail panel.
4. Drag an issue on the board and show the SSE update in a second tab.
5. Move issues into a sprint and open the backlog.
6. Create a space, add nested pages, drag a page, and edit a Japanese page.
7. Add a comment, save a version, upload an attachment, and preview/restore history.
8. Search `設計`, `ｼｽﾃﾑ`, then `設書` to show phrase matching and the negative case.
9. Open `⌘K`, search, and jump to the page/issue.
10. Adjust notification preferences, show the bell/inbox, and finish on `/dev/ui` in dark mode.
