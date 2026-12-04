# Project Plan — Part II: Feature Specifications (section 6)

*Back to [Part I: Foundations](00-foundations.md). Behavior and acceptance criteria for every v1 feature. Sprint tasks in [Part V](09-roadmap.md) reference these ACs by number.*

## 6. Feature specifications

Format: behavior and rules first, then **AC** (acceptance criteria). Every AC is testable; the sprint tasks in section 9 reference these by number.

### 6.1 Authentication (passwordless)

**Flow**
1. `/login`: user enters an email. The response is always "If this address can sign in, we sent you an email", with the same status code and similar timing whether or not the address exists.
2. The email contains a magic link (`APP_URL/login/verify?token=...`) and a 6-digit code.
3. The link opens a page that shows **"Sign in as name@example.com" with a button**. The token is consumed only by the POST that the button sends, never by a GET. Mail scanners and link previewers open URLs automatically; consuming on GET would burn the link before the person sees it.
4. Alternative: type the 6-digit code on the original `/login` page (useful when the email is opened on another device).

**Rules**
- Who may receive a link: an existing `active` or `invited` user, or `INITIAL_ADMIN_EMAIL` while the instance has zero users. New addresses are only created by an admin invitation; `ALLOWED_EMAIL_DOMAINS` optionally restricts which domains admins may invite. Placeholder and deactivated users never.
- Token: 32 random bytes, stored as SHA-256. Code: stored as HMAC-SHA-256 keyed by `APP_SECRET` over `id || code`; compared in constant time. Both expire after `LOGIN_TOKEN_TTL_MINUTES`, are single use, and a new request invalidates the previous unconsumed token for that email. Five wrong codes kill the token.
- Rate limits (table `rate_limits`): 5 emails per address per hour, 30 per IP per hour, 20 verify attempts per IP per 10 minutes. Exceeding returns `RATE_LIMITED`.
- Session: random 32-byte cookie `__Host-sid` (`HttpOnly; Secure; SameSite=Lax; Path=/`), SHA-256 stored in `sessions`. Sliding expiry (`SESSION_TTL_DAYS`); `last_seen_at` is written at most every 10 minutes.
- Profile shows active sessions with "Sign out" and "Sign out everywhere". Deactivating a user deletes all their sessions in the same transaction.
- Invite: an admin enters an email; the user is created as `invited` and receives the normal login email with a welcome line. First successful login sets `active`.

**AC**
- [ ] Unknown email and known email produce identical responses (status, body, and timing within 50 ms in a test).
- [ ] A link fetched by GET (simulated scanner) still works afterwards; the POST consumes it; a second POST fails.
- [ ] Code fails after the 5th wrong attempt even if the 6th is correct.
- [ ] Expired token, consumed token, and token for a deactivated user are rejected with a generic message.
- [ ] Cookie flags are asserted in an integration test; sign out everywhere invalidates other sessions immediately.
- [ ] With `MAIL_DEV_LOG=true` the link is printed to the console; with Mailpit it is visible at :8025.

### 6.2 Projects, spaces, and access

**Creating a project (target: first issue within 30 seconds)**
- Dialog fields: Name (required); Key (auto-suggested from the name, editable; `^[A-Z][A-Z0-9]{1,9}$`, unique, not in the reserved list `API, NEW, ADMIN, BROWSE, SETTINGS, DEV`); Workflow template (default **Simple**); Access: *Private* / *Everyone can view* / *Everyone can edit* (maps to `default_role` null / viewer / editor).
- The creator becomes project admin. A default workflow, an initial status, and a default board are created in the same transaction.

**Roles** (same model for projects and spaces)

| Action | Viewer | Editor | Admin |
|---|---|---|---|
| View project/space, issues, pages, boards, search results | yes | yes | yes |
| Create/edit issues and pages, comment, upload attachments | no | yes | yes |
| Move issues, manage sprints, edit page tree, restore page versions | no | yes | yes |
| Delete issues/pages (soft delete, restorable 30 days) | no | yes | yes |
| Edit own comments; delete own comments | no | yes | yes |
| Delete anyone's comment | no | no | yes |
| Workflow, labels, members, default access, archive, permanent delete, restore from trash | no | no | yes |

**Rules**
- Effective role = the higher of the user's explicit membership role and `default_role` (if set). Instance admins are Admin everywhere, including private resources, and see a banner "Viewing as instance admin" where they have no membership.
- A user with no effective role gets `NOT_FOUND` (never `FORBIDDEN`) for that resource.
- The last project/space admin cannot be removed or demoted by another project admin (instance admins can).
- Archived projects/spaces are read-only and hidden from default lists.

**AC**
- [ ] A table-driven test covers every role x action x resource x `default_role` combination (see S2-01).
- [ ] Private project is invisible (404 and absent from lists, search, notifications, and entity-link chips) to non-members.
- [ ] Creating a project from the dialog with defaults takes at most 3 inputs (name, confirm key, create).

### 6.3 Workflow (per project)

- A workflow is a set of **statuses** (name, category `todo`/`in_progress`/`done`, color, position) and **transitions** (from status or "any", to status, optional name, optional rules).
- Rules: `requireAssignee`, `requireComment`. Nothing else in v1 (no validators, post-functions, or conditions).
- Invariants enforced in `core`: exactly one initial status; at least one status in each category; status names unique per project; transition (from, to) unique; a transition cannot target the same status it starts from.
- Entering a `done`-category status sets `resolved_at`; leaving it clears it.
- Deleting a status requires choosing a replacement status; affected issues are moved in the same transaction and an activity event is written for each.
- Templates:

| Template | Statuses (category) | Transitions |
|---|---|---|
| **Simple** (default) | To Do (todo, initial), In Progress (in_progress), Done (done) | any to any |
| **Dev** | Backlog (todo, initial), To Do (todo), In Progress (in_progress), In Review (in_progress), Done (done) | Backlog to To Do; To Do to In Progress; In Progress to In Review or To Do; In Review to Done or In Progress; Done to To Do; any to Backlog |
| **Bug triage** | New (todo, initial), Confirmed (todo), Fixing (in_progress), Verifying (in_progress), Closed (done), Won't fix (done) | linear, plus any to Won't fix |

- Editor UI: a status list (drag to reorder, category dropdown, color swatch, "initial" radio) and a **matrix** (rows = from, columns = to, checkbox per cell, plus an "any" row), with a rules popover per transition. No graph editor in v1.

**AC**
- [ ] `transition()` rejects a missing transition with `BAD_REQUEST` and `reason: "NO_TRANSITION"`; a violated rule gives `reason: "REQUIRE_COMMENT"` or `"REQUIRE_ASSIGNEE"`.
- [ ] Moving an issue into and out of `done` toggles `resolved_at` (tested for both board drag and detail-panel change).
- [ ] Deleting a status with 50 issues moves them atomically; no orphan issue is possible (FK + test).
- [ ] Switching a project from Simple to Dev template is done by editing, not by re-creating; existing issues keep their status.

### 6.4 Issues

**Fields:** key (`PROJ-123`, read-only), type, title (required, up to 255 chars), description (rich text), status, assignee, reporter, priority, estimate (points or hours per project), start date, due date, parent, sprint, labels, attachments, links, comments, activity.

**Hierarchy:** epic > story/task/bug > subtask (rules in 5.5). Changing an issue's type or parent revalidates the hierarchy and returns `BAD_REQUEST` with a readable reason.

**Creation**
- Global shortcut `c` opens the create dialog (type, title, project, optional description and assignee). Pressing Enter in the title creates; Cmd/Ctrl+Enter creates and opens; "Create another" keeps the dialog open.
- Quick-create: an inline row at the bottom of each list group, backlog sprint, and board column (title only; Enter to create, Esc to cancel).
- Reporter defaults to the current user, assignee to empty (project setting "default assignee: creator" is **not** in v1).

**Detail view** (side panel from list/board/backlog; full page at `/browse/KEY`)
- Header: type icon + key (click copies link), title (inline edit), status button (shows allowed transitions only), "..." menu (copy link, copy key, move to project is **not** in v1, delete).
- Main column: description editor, sub-issues (progress bar + inline add), linked issues, attachments, then tabs **Comments / Activity / All** (default Comments).
- Side column ("properties", Notion style): assignee, reporter, priority, estimate, sprint, labels, start date, due date, parent/epic, created/updated, external source link if imported.
- Every property edits inline on click and saves on blur/selection; a failed save reverts the field and shows a toast. Concurrency uses `version`; a conflict shows "Someone else changed this issue" with a one-click refresh that preserves the draft text of the field you were editing.

**Other rules**
- Bulk actions from the list (up to 200 issues): change status (only if a common transition exists), assignee, priority, sprint, add/remove label, delete.
- Soft delete; trash is per project (Admin sees "Deleted issues" in settings, restore within 30 days).
- Keys never change. If a post-v1 Jira import contains a moved issue, the old key is stored in `issue_key_aliases` and `/browse/OLD-12` redirects.

**AC**
- [ ] Two concurrent creates in one project get consecutive numbers with no duplicates (integration test with 50 parallel creates).
- [ ] Editing the same issue from two sessions yields a `CONFLICT` for the second save and no lost update.
- [ ] Hierarchy violations are rejected in `core`, not only in the UI.
- [ ] Every write creates exactly one `issue_events` row per changed field group in the same transaction.
- [ ] Japanese titles and descriptions round-trip through create, edit, search, email, and export without corruption.

### 6.5 Query language and saved filters

One small language used by the filter bar in List, Board, Backlog and the search page.

```
query  := term (space term)*
term   := ["-"] ( field op value | text )
field  := status | type | priority | assignee | reporter | label | sprint | parent
        | epic | created | updated | due | start | resolved | key | is
op     := ":" | "!=" | ">" | ">=" | "<" | "<="
value  := word | "quoted string" | list(a,b,c) | me | none | today | relative(-7d, +2w) | YYYY-MM-DD
text   := word | "quoted phrase"
```

Examples: `status:"In Progress" assignee:me`, `type:bug priority>=high -label:wontfix`, `due<today is:open`, `sprint:active`, `parent:PROJ-12`, `login error` (free text).

**Rules**
- Terms are ANDed; commas inside a value are OR (`status:todo,review`); a leading `-` negates.
- `is:` accepts `open` (not in a done category), `done`, `overdue`, `blocked` (has an unresolved "blocked by"), `unassigned`.
- `sprint:` accepts `active`, `backlog`, `none`, or a sprint name.
- Free text goes through the same tokenizer as search (6.10), so Japanese terms work.
- Parsing is strict: errors highlight the offending range and the query is never partially executed. The parser outputs an AST; the SQL builder only emits parameterized SQL from a **whitelist of fields**.
- UI: the filter bar shows chips; chips and the raw text stay in sync both ways; typing offers autocomplete for fields and values (statuses, users, labels, sprints of the current project).
- Saved filters are personal in v1.0 (`shared` column exists; sharing is on the cut line, section 2.3). They appear in the view's sidebar section and in the palette.

**AC**
- [ ] Parser has a fuzz test (random strings never throw anything but a typed parse error and never produce SQL from invalid input).
- [ ] Each field/operator pair has a SQL-level test against seeded data, including `none`, negation, and lists.
- [ ] SQL-injection test strings (quotes, `;`, comments) are treated as text.

### 6.6 Views

**List / table (`/p/[key]/list`)**
- Virtualized rows (TanStack Virtual), 36 px comfortable or 28 px compact. Default columns: key, type, title, status, assignee, priority, due, updated. Toggle more: estimate, sprint, labels, parent, reporter, created.
- Sort by any column; group by none/status/assignee/epic/sprint/priority; groups collapse; counts in group headers.
- Cells edit inline (status, assignee, priority, estimate, dates, labels). Multi-select with shift/click and checkbox column; selection bar for bulk actions.
- Pagination is keyset-based and invisible to the user (infinite scroll).

**Board (`/p/[key]/board`)**
- Columns = project statuses in order; scope toggle **Active sprint / All issues** (default Active sprint if one exists). Swimlanes: none / assignee / epic.
- Card: type icon, key, title (2 lines), priority icon, assignee avatar, estimate, due date (red if overdue), label chips (max 2 + count), blocked indicator.
- Drag a card to another column = a transition (validated). If the move needs a comment or assignee, a small dialog asks for it. Invalid targets show a "not allowed" state during the drag. Reordering inside a column changes `rank`.
- Keyboard: focus a card, Space to lift, arrows to move, Space to drop, Esc to cancel; screen reader announcements via dnd-kit.
- Column header shows count and sum of estimates. No WIP limits in v1.
- Live updates: other users' moves appear within 2 seconds (SSE invalidation).

**Backlog (`/p/[key]/backlog`)**
- Sections: each non-closed sprint (planned/active, with dates, goal, issue count, estimate sum) followed by **Backlog**. Drag issues between sections and reorder. Create sprint button; sprint menu: edit, start, complete, delete (only if empty or issues go to backlog).
- Start sprint: name, goal, start and end dates (default today + 2 weeks). Only one active sprint per project.
- Complete sprint: shows done vs open counts and asks where open issues go (next planned sprint, new sprint, or backlog). Writes the final `sprint_daily_stats` row.
- Right panel: selected issue detail.

**Timeline / Gantt (`/p/[key]/timeline`)**
- Rows: epics (collapsible) with their children, then issues without an epic, then "Unscheduled" (no dates) in a side list. Bars span `start_date` to `due_date`; an issue with only a due date shows a milestone diamond; epics without own dates derive their span from children.
- Zoom: day / week / month / quarter. Today line, weekend shading. Left pane has key, title, assignee and scrolls in sync with the chart.
- Interactions: drag a bar to move, drag its edges to resize (updates dates, optimistic with rollback on failure); drag from the unscheduled list onto the chart to set dates; drag from a bar's end handle to another bar to create a **blocks** dependency (cut-line item 2: otherwise create links from the detail panel).
- Dependencies are drawn as arrows (finish-to-start). If a blocker's end is later than the blocked item's start, the arrow turns red and the row shows a warning icon; **no auto-rescheduling** in v1.
- Implementation: custom SVG; all geometry is computed by pure functions `layoutGantt(issues, links, zoom, range)` that are unit-tested without a DOM (see S7-03).
- Performance: smooth at 500 visible bars (virtualized rows, windowed columns).

**Burndown** (cut-line item 3): sprint report on the backlog/board header showing ideal vs remaining (by estimate; toggle by count) from `sprint_daily_stats`.

**AC**
- [ ] List scrolls 100k seeded issues at 60 fps (no frame over 50 ms in a profile test) with filters applied server-side.
- [ ] Dragging a card to a status with no transition is rejected visibly and the card returns.
- [ ] Completing a sprint with open issues moves them as chosen and the data in `sprint_daily_stats` is consistent.
- [ ] `layoutGantt` is deterministic: the same input yields identical output (snapshot tests, including time-zone edge cases because dates are `date` values).
- [ ] Gantt drag updates `start_date`/`due_date` and refuses `due < start`.

### 6.7 Rich text editor (issues, comments, pages)

Tiptap on ProseMirror in `packages/editor`; the document JSON is the stored format.

**Nodes:** paragraph, heading (levels 1-3), bullet list, ordered list, task list, blockquote, code block (syntax highlighting via lowlight, language picker), divider, table (header row/column, add/remove, column resize, merge cells is **not** in v1 except for imported colspan/rowspan which render read-only-safe), image, file attachment block, callout (info, tip, warning, error, note), toggle (collapsible), mention (user), issue reference (chip with key and status), page link, **unsupported-macro placeholder** (import only), hard break.
**Marks:** bold, italic, underline, strike, inline code, highlight (3 colors), link.

**Interactions**
- Slash menu (`/`), floating bubble menu on selection, block drag handle with "turn into" menu, Markdown shortcuts (`#`, `-`, `1.`, `[]`, `>`, ```` ``` ````, `---`), paste handling (Markdown text, HTML from Docs/Word/Confluence/Jira cleaned to the schema, images from clipboard uploaded as attachments), drag-and-drop files.
- Triggers: `@` user, `#` issue (by key or title search), `[[` page.
- Comment editor is the same component with a reduced node set (no headings, tables, callouts, toggles) and Cmd/Ctrl+Enter to submit.
- **Japanese input (IME) is a first-class requirement:** while a composition is active (`event.isComposing` or key code 229), Enter must never submit, confirm a slash/mention item, or trigger a Markdown shortcut; input rules and the mention/slash menus open only after composition ends. Applies to the title input, quick-create rows, filter bar, comment editor, and every `Enter` shortcut in the app.
- Autosave for pages and issue descriptions (2 s debounce, plus on blur and before navigation). Status text: "Saving…", "Saved", "Offline, retrying".
- Read-only rendering uses `<RichContent>` (no editor instance), so long lists of comments stay light.

**Server-side functions in `packages/editor`** (pure, shared with importers): `toPlainText(doc)`, `extractReferences(doc)` (users, issues, pages), `toMarkdown(doc)`, `fromMarkdown(md)`, `validateDoc(doc)` (schema check on every write; unknown nodes are rejected), `adfToDoc(adf)` and `storageToDoc(xhtml)` (section 7).

**AC**
- [ ] Every node and mark has a round-trip test (doc to Markdown to doc, where representable) and a `validateDoc` test.
- [ ] Playwright test with simulated IME composition (Japanese) in title, comment, and editor body: Enter during composition does not submit; Enter after commit does.
- [ ] Pasting HTML from Word, Google Docs, and Confluence produces only schema nodes (golden tests on fixtures).
- [ ] A 50,000-word page remains editable (typing latency under 50 ms p95 in the performance test).
- [ ] `extractReferences` result is stored in `entity_links` in the same transaction as the content write.

### 6.8 Spaces and pages

**Space home** (`/s/[key]`): page tree on the left (sidebar), main area shows the space's home page (or the "Pages" overview with recently updated pages if none is set).

**Page tree:** nested pages, drag to reorder or re-parent (cycle prevention), keyboard accessible; context menu: new child, rename, duplicate, move to another space, copy link, delete. Moving to another space revalidates permissions on both ends and rewrites `space_id` for the whole subtree in one transaction.

**Page view/edit**
- Title (large, inline), breadcrumbs, last edited by/when, tags, "..." menu. No separate "edit mode": the page is editable for Editors and read-only for Viewers. A toggle switches reading width: **Normal** (720 px) / **Wide** (1040 px).
- Right rail (collapsible): outline from headings, backlinks, page comments.
- Autosave as in 6.7. Concurrency uses `version`: if someone else saved while you were editing, a banner appears ("Alex saved a newer version 1 minute ago") with **Review** (side-by-side, copy your changes) and **Overwrite**; there is no silent merge in v1.
- **Versions:** a snapshot is written when the page has been idle for 5 minutes after changes, when a person leaves the page, and on **Restore**. History lists versions (author, time); viewing one is read-only; **Restore** creates a new version from an old one. Page diff view is cut-line item 7.
- **Trash:** deleting moves a page and its descendants to the space trash (30 days); Admins restore or permanently delete.
- **Templates:** 4 built-in (Blank, Meeting notes, Decision record, Project brief). Per-space templates (any page marked `is_template`) are cut-line item 5.
- **Comments:** page-level thread list in the right rail, resolve/unresolve, replies one level deep. Inline (anchored) comments are **not** in v1.
- **Export:** Markdown (single page, or a space as a zip with attachments) and PDF via print stylesheet. Import: Markdown file(s) as pages (cut-line item 8).

**AC**
- [ ] Moving a page under its own descendant is rejected.
- [ ] Restoring a trashed parent restores its descendants with their original order.
- [ ] Two sessions editing: the second save gets `CONFLICT`, the banner appears, and no content is lost (Playwright with two contexts).
- [ ] Version snapshots are not created on every keystroke (assert at most one per idle period in a test using fake timers).
- [ ] Export then import round-trips a page with headings, lists, tables, code, and Japanese text.

### 6.9 Comments

- On issues and pages. Editor per 6.7. Edit shows "(edited)"; delete is soft and shows "Comment deleted" only if it has replies.
- `@mentions` create notifications and `entity_links`; mentioning someone without access to the resource does **not** notify them (and the editor warns).
- Activity tab interleaves comments and `issue_events`.

**AC:** mention without access produces no notification and a visible warning; comment bodies pass `validateDoc`; edit window is unlimited for authors, and admins can delete any comment.

### 6.10 Search

**Scope:** issues (title, description) and pages (title, body). Comments are not searched in v1.

**CJK-aware tokenization (ADR-002).** PostgreSQL's `simple` configuration splits on spaces, so Japanese text would become a few giant tokens. We tokenize in the application with a pure function `tokenizeForSearch(text)` in `packages/core`:
1. Normalize with Unicode NFKC (full-width Latin/digits become ASCII, half-width katakana become full-width) and lowercase.
2. Split into runs of Han/Hiragana/Katakana/Hangul characters and runs of everything else.
3. For each CJK run, emit **overlapping bigrams** as consecutive tokens (`システム設計` gives `シス ステ テム ム設 設計`); a one-character run is emitted as-is. For non-CJK runs, emit lowercase word tokens (letters/digits split on punctuation, keeping `-` and `_` inside identifiers such as `PROJ-123`).
4. Join tokens with spaces. The result is stored in `search_title` / `search_body`.

**Query side:** the same function tokenizes the user's query. Tokens of a CJK run are joined with the phrase operator `<->`, so bigrams must be adjacent (this avoids false positives); separate words are ANDed; a trailing word gets prefix matching (`:*`) for Latin text. A one-character CJK query cannot use bigrams: it matches titles via the trigram/ILIKE path only, and the UI says so in a hint.

**Ranking:** `ts_rank_cd` on the weighted vector (title A, body B), plus a boost for exact key match, recency (gentle), and for pages vs issues by the context the person is in. Equal scores sort by `updated_at desc`.

**Permissions:** the search SQL joins the caller's accessible projects/spaces (explicit membership or `default_role`, or all for instance admins). Never filter after the query; never return a count that leaks hidden results.

**Snippets:** produced in the application from `body_text` (original text): find the first occurrence of the matched terms, cut about 80 characters of context each side, and highlight. (PostgreSQL's `ts_headline` is not used because it works on the tokenized text.)

**UI:** the global palette (Cmd/Ctrl+K) searches as you type (150 ms debounce), shows recent items when empty, and jumps directly when the input matches an issue key. `/search` offers type filter (all/issues/pages), project/space filter, assignee, updated-after, and pagination.

**AC**
- [ ] Japanese fixtures: a page titled `システム設計書の更新` is found by `設計`, `設計書`, `システム設計`, `ｼｽﾃﾑ` (half-width) and `システム`; it is not found by `設書` (non-adjacent).
- [ ] English fixtures: stemming is not performed (`running` does not match `run`); prefix matching finds `onboard` for `onboarding`. This behavior is documented.
- [ ] A user without access never sees a restricted item in results, counts, or palette (authz test).
- [ ] With the large seed (100k issues, 10k pages) search p95 is under 400 ms.
- [ ] `pnpm app search:reindex` rebuilds all search columns and is idempotent.

### 6.11 Notifications

**Events and recipients**

| Event | Recipients |
|---|---|
| Issue assigned to you | The new assignee |
| You are @mentioned (issue, comment, page, page comment) | The mentioned user, if they can view the resource |
| Comment added | Issue/page watchers, excluding the author |
| Status changed, priority/due date changed | Issue watchers |
| Issue due within 24 hours / now overdue | Assignee (and reporter for overdue) |
| Page edited | Page watchers, **digest only** (never instant) |

**Watching:** you auto-watch issues you create, are assigned, or comment on, and pages you create; Watch/Unwatch button on every issue and page. Actors never notify themselves.

**Delivery**
- In-app: bell with unread count, inbox page, mark read / mark all read, live via SSE.
- Email, instant: coalesced per user and issue for 60 seconds (several changes in a minute become one email). Subject starts with the issue key; body shows the change and a "View" button; a footer links to notification preferences and a one-click unsubscribe for that issue.
- Email digest (cut-line item 4): one daily email at 08:00 in `INSTANCE_TIMEZONE` summarizing unread in-app notifications and page edits; skipped if empty.
- Preferences (profile): per event type, in-app on/off and email instant/digest/off; defaults: email instant for assigned and mentions, digest for the rest.
- Email templates (react-email) are available in English and Japanese; the language follows the recipient's locale.

**AC**
- [ ] Notification rows are created in the same transaction as the triggering change (no event without a row, no row for a rolled-back change).
- [ ] Ten changes to one issue within a minute produce one email per watcher.
- [ ] A user who cannot view an issue never receives a notification or email naming it.
- [ ] Japanese subject lines and bodies are correctly encoded (tested via Mailpit API: subject decodes to the original text).

### 6.12 Files and attachments

- Upload: multipart to `/api/files/upload`, up to `MAX_UPLOAD_MB`; returns attachment metadata. Used by the editor (images, files), issue attachments panel, and avatars.
- Download/preview: `/api/files/[id]` checks the user's access to the parent issue/page on every request; supports range requests; `Cache-Control: private`.
- Safety: sniff the content type from bytes and compare with the declared one; serve images, PDF, and video inline; serve everything else (and SVG, HTML) with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`; add `Content-Security-Policy: sandbox` on all file responses; non-ASCII file names use `filename*=UTF-8''...`.
- Storage keys are random (`yyyy/mm/<uuidv7>`); the original name lives only in the database. Orphans (uploaded but never referenced for 24 hours) are cleaned by a nightly job. Soft-deleted attachments are purged with their parent after 30 days.
- Image thumbnails and virus scanning are not in v1 (documented; ClamAV hook is a post-v1 idea).

**AC:** a viewer cannot download an attachment of a private project (test); a `.html` upload is never rendered inline; a file name with Japanese characters downloads with the correct name in Chrome, Safari, and Firefox (Playwright).

### 6.13 Administration

- `/admin/users`: list, invite by email, deactivate/reactivate, toggle instance admin, resend invite, merge placeholder user (7.5).
- `/admin/settings`: instance name, default locale and timezone (read from env, shown, not editable in v1), allowed email domains (read-only display), send test email, version and health info (database, worker heartbeat, queue depth, failed jobs in the last 24 hours, storage usage).
- `/admin/imports`: section 7.
- Audit log is not in v1; admin actions are written to the structured application log.

### 6.14 Profile and preferences

Name, avatar, timezone, language (English/Japanese), theme (System/Light/Dark), density (Comfortable/Compact), notification preferences, active sessions, "Download my data" is **not** in v1.

### 6.15 Non-functional requirements

| Area | Requirement |
|---|---|
| Performance (large seed: 100k issues, 10k pages, 50 users) | List/board first data under 300 ms p95 server time; issue detail under 150 ms; page open (render) under 1 s on a mid laptop; search under 400 ms p95; move a card under 100 ms server time |
| Browsers | Last 2 versions of Chrome, Edge, Firefox, Safari (macOS/iOS) |
| Responsive | Fully usable from 1024 px; reading, commenting, and triage usable from 360 px; sidebar becomes a drawer under 768 px; Gantt is desktop-only (shows a notice on narrow screens) |
| Accessibility | WCAG 2.2 AA for all core flows; keyboard operation for everything including drag and drop; axe checks in CI on key pages |
| Security | Baseline in 10.6; authz tests generated for every procedure; no secret ever logged |
| Reliability | Documented backup and restore; restore tested in CI; migrations run under an advisory lock |
| Privacy | No analytics or external network calls from the app by default (fonts and assets are self-hosted); outbound calls only to SMTP, S3 (if configured), and Atlassian (during imports) |
| Observability | Structured logs with request IDs, `/api/healthz`, slow-query log (over 200 ms), job failure counters on the admin health page |

