# Project Plan — Part IV-a: UI Layouts for the Main Pages

*Back to [Part IV: Design System](08-design-system.md); index in [README.md](README.md). These are the approved v1 layouts. Tokens come from [`packages/ui/src/tokens.css`](../../packages/ui/src/tokens.css); the live gallery is `/dev/ui`. Every layout lists its component tree, states, responsive behavior, and keyboard model. Build tasks reference this document from Sprint 1 onward.*

## 8a.1 Screen inventory

| # | Route | Screen | Primary user | Layout family |
|---|---|---|---|---|
| 1 | `/login`, `/login/verify` | Sign in | everyone | Centered card |
| 2 | `/` | Home | everyone | Dashboard (2 columns) |
| 3 | `/projects` | Projects | everyone | Collection list |
| 4 | `/p/[key]/list` | Issue list | editor+ | Data table + panel |
| 5 | `/p/[key]/board` | Board | editor+ | Columns |
| 6 | `/p/[key]/backlog` | Backlog | editor+ | Split list + panel |
| 7 | `/p/[key]/timeline` | Timeline / Gantt | editor+ | Split chart |
| 8 | `/browse/[issueKey]` | Issue detail (full page) | editor+ | Two-column document |
| 9 | `/spaces` | Spaces | everyone | Collection list |
| 10 | `/s/[key]`, `/s/[key]/p/[pageId]/[slug]` | Space home / Page | everyone | Tree + document + rail |
| 11 | `/search` | Search results | everyone | List with filters |
| 12 | `/notifications` | Notifications | everyone | Inbox list |
| 13 | `/p/[key]/settings/*` | Project settings | admin | Section nav + form |
| 14 | `/admin/*` | Admin (users/settings/imports) | instance admin | Section nav + panel |
| 15 | `/settings/profile` | Profile and preferences | everyone | Section nav + form |
| 16 | `/dev/ui` | Component gallery | developers | Grid of specimens |

All authenticated screens share the app chrome (8a.2). The issue detail side panel reuses screen 8 in a 480 px panel.

## 8a.2 Global chrome (app shell)

```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ ◧  Acme                                   ⌘K  Search or jump to…            🔔3   ◉ KS     │ 48
├──────────────────┬───────────────────────────────────────────────────────────────────────────┤
│ ⌂ Home           │                                                                           │
│ ▤ My issues      │                                                                           │
│ ▦ Projects       │                              main content                                 │
│ ▥ Spaces         │                                                                           │
│ ♢ Notifications  │                                                                           │
│                  │                                                                           │
│ ── Pinned ─────  │                                                                           │
│   PROJ  Product  │                                                                           │
│   DOCS  Handbook │                                                                           │
│                  │                                                                           │
│                  │                                                                           │
│ ⚙ Settings       │                                                                           │
└──────────────────┴───────────────────────────────────────────────────────────────────────────┘
  240 px (collapses to 56)                       content max 1600 px, 24 px padding
```

- **Top bar:** sidebar toggle, breadcrumb/product, global search button (opens palette), notification bell with unread count, user avatar menu (profile, theme, sign out). 48 px, `--bg-surface`, bottom border `--border-subtle`.
- **Sidebar:** primary nav (Home, My issues, Projects, Spaces, Notifications), a Pinned section (up to 6 projects/spaces), and Settings at the bottom. Active item uses `--accent-subtle` + accent text + 2 px left indicator. Collapsible to 56 px with tooltips; becomes a drawer below 768 px.
- **Main:** independent scroll, `--bg-canvas`, page header 56 px with title + primary action, content below.
- **Skip link** "Skip to content" is the first focusable element. Landmarks: `nav`, `main`, `complementary` for rails.

## 8a.3 Sign in and verify

```
┌──────────────────────────────── canvas ────────────────────────────────┐
│                                                                        │
│                    ┌──────────────────────────────┐                    │
│                    │  ◈  Acme                     │                    │
│                    │  Sign in to your workspace   │                    │
│                    │                              │                    │
│                    │  Email                       │                    │
│                    │  [ you@example.com        ]  │                    │
│                    │  [ Continue               ]  │                    │
│                    │                              │                    │
│                    │  We'll email you a link and  │                    │
│                    │  a 6-digit code.             │                    │
│                    └──────────────────────────────┘                    │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

**Verify page:** "Sign in as ken@example.com", primary `Sign in` button (POST), secondary divider, six single-digit code inputs that auto-advance and paste as a group, "Use another address" link. A `Referrer-Policy: no-referrer` is set on this page so the token never leaks through a referrer (Part VI §10.6).

**States:** submitting (button spinner, inputs disabled), rate-limited (inline banner with retry time), invalid/expired (generic message + "Request a new link"), success (redirect to return URL or Home). **Responsive:** card 400 px, full width minus 24 px under 480 px. **Keyboard:** Enter submits email; code inputs support arrow keys and Backspace; focus starts in the email field.

## 8a.4 Home

```
│ Good afternoon, Ken                                                          [+ New issue]   │
│                                                                                            │
│ ┌ My open issues  7 ─────────────────────────────┐ ┌ Recent pages ───────────────────────┐ │
│ │ ● PROJ-124  システム設計書の更新   In Progress  │ │ ▤ システム設計書の更新   DOCS  2 min │ │
│ │ ○ PROJ-128  Fix login redirect    To Do        │ │ ▤ 設計レビューガイド     DOCS  1 hr  │ │
│ │ ○ PROJ-131  Add SSO hint          To Do        │ │ ▤ Onboarding checklist   DOCS  yest. │ │
│ │ … View all                                      │ │ … View all                            │ │
│ └─────────────────────────────────────────────────┘ └──────────────────────────────────────┘ │
│ ┌ Recent activity ─────────────────────────────────────────────────────────────────────────┐ │
│ │ ◉ A. Ito moved PROJ-124 to In Progress · 2 min ago                                        │ │
│ │ ◉ K. Sato commented on 設計レビューガイド · 1 hr ago                                      │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────┘ │
```

**Component tree:** page header (greeting + create), two-column grid (`1.4fr 1fr`), `IssueList` (compact), `PageList`, `ActivityFeed`. **States:** first-run empty → "Create your first project" + "Invite your team" actions; no open issues → positive empty state; loading → three skeletons. **Responsive:** columns stack at `< 1024 px`; activity full width. **Keyboard:** `c` opens create; `g h` returns Home.

## 8a.5 Projects list

```
│ Projects                                                        [Search projects]  [+ New] │
│                                                                                            │
│ ┌ Key ── Name ──────────────── Access ──────── Open ─── Updated ─────────────────────────┐ │
│ │ PROJ    Product website       Everyone view   38     2 min ago                           │ │
│ │ OPS     Operations            Private         12     yesterday                           │ │
│ │ DOC     Documentation         Everyone edit   0      3 days ago                          │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────┘ │
│ (card grid on narrow screens: name, key, open count, access, updated)                       │
```

**States:** empty → "No projects yet. Create your first project."; no search results → Clear search; archived toggle. **Create project dialog:** Name (required), Key (auto-suggested, editable, uppercase), Workflow template (Simple default), Access (Private / Everyone view / Everyone edit). Target: first issue in ≤ 30 seconds (Part II §6.2).

## 8a.6 Issue list (`/p/[key]/list`)

```
│ PROJ · Product website      [List*] [Board] [Backlog] [Timeline]              [+ New issue] │
│ ┌ Filter ─────────────────────────────────────────────────────────────────────────────────┐ │
│ │ status:"In Progress" ×  assignee:me ×   + Add filter        Group: Status ▾   Sort: ⇅   │ │
│ └─────────────────────────────────────────────────────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ ☐   Key       Type  Title                          Status         Assignee   Due       │ │
│ ├─────────────────────────────────────────────────────────────────────────────────────────┤ │
│ │ ☐   PROJ-128  ▸Bug  Fix login redirect             ● In Progress  ◉ A. Ito   Dec 4     │ │
│ │ ☐   PROJ-127  ▸Tsk  システム設計書の更新            ○ To Do        ◉ K. Sato  Dec 6     │ │
│ │ ☐   PROJ-126  ▸Tsk  Index page ranking             ● In Progress  ◉ A. Ito   —         │ │
│ │ …                                                                                        │ │
│ └─────────────────────────────────────────────────────────────────────────────────────────┘ │
│ 38 issues · showing 1–50 · scroll for more                                                  │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Columns:** key, type, title, status, assignee, priority, due, updated; toggle estimate, sprint, labels, parent, reporter, created. **Behavior:** virtualized rows (36/28 px), sticky header, sort any column, group by none/status/assignee/epic/sprint/priority with collapsible headers and counts, inline edit for status/assignee/priority/estimate/dates/labels, shift-click range selection, checkbox column, bulk action bar. Click a row opens the issue panel (8a.10); the panel can expand to the full page. **States:** loading skeleton rows; empty → "No issues yet" + Create; filtered-empty → "No issues match these filters" + Clear; error → inline retry. **Responsive:** hide non-essential columns under 1024 px; horizontal scroll with sticky key column; panel becomes full screen. **Keyboard:** `j/k` move, `Enter` open, `x` select, `c` create, `/` focus filter.

## 8a.7 Board (`/p/[key]/board`)

```
│ PROJ · Product website   [List] [Board*] [Backlog] [Timeline]   Scope: (Active sprint) All   [+ New] │
│ Swimlanes: None ▾                                                                                    │
│ ┌ To Do  5 · 13 pts ──────┐ ┌ In Progress  3 · 8 pts ──┐ ┌ Done  12 · 34 pts ───────┐              │
│ │ ┌─────────────────────┐ │ │ ┌─────────────────────┐ │ │ ┌─────────────────────┐ │              │
│ │ │▸Bug  PROJ-128      │ │ │ │▸Tsk  PROJ-124      │ │ │ │▸Tsk  PROJ-101      │ │              │
│ │ │Fix login redirect   │ │ │ │システム設計書の更新 │ │ │ │Ship navigation      │ │              │
│ │ │▮High  ◉AI  3d  2   │ │ │ │▮Med  ◉KS  5d       │ │ │ │▮Low  ◉AI  —        │ │              │
│ │ └─────────────────────┘ │ │ └─────────────────────┘ │ │ └─────────────────────┘ │              │
│ │ + Quick create          │ │ + Quick create          │ │                         │              │
│ └─────────────────────────┘ └─────────────────────────┘ └─────────────────────────┘              │
```

**Card:** type icon + key, title (2 lines), priority icon, assignee avatar, estimate, due (danger if overdue), max 2 labels + count, blocked indicator. **Header:** column name, count, estimate sum. **Behavior:** drag across columns = validated transition; if a rule needs a comment/assignee, a small dialog collects it; invalid targets show a "not allowed" state; reorder in a column changes rank; live updates via SSE within 2 s. **States:** no active sprint → scope defaults to All; empty column → "Drop issues here"; loading → column skeletons. **Responsive:** columns scroll horizontally under 1024 px; swimlanes only ≥ 1024 px. **Keyboard:** Tab to a card, Space to lift, arrows to move, Space to drop, Esc to cancel; announcements via a live region.

## 8a.8 Backlog (`/p/[key]/backlog`)

```
│ [List] [Board] [Backlog*] [Timeline]                                                  [+ New issue] │
├──────────────────────────────────────────────────────┬───────────────────────────────────────────┤
│ Sprint 12 · Nov 25 – Dec 8                       ⋯   │  ▸ Task  PROJ-124                         │
│ Goal: ship search and the design-system page         │  システム設計書の更新                     │
│ 8 issues · 21 pts                                    │  [In Progress ▾]                  [⋯]     │
│ ≡ PROJ-128  Fix login redirect            High       │  ───────────────────────────────────────  │
│ ≡ PROJ-124  システム設計書の更新          Medium     │  Description                              │
│ ≡ PROJ-126  Index page ranking            Medium     │  …                                        │
│                                                      │  Sub-issues  ▓▓▓░░ 3/5          + Add     │
│ Backlog · 42 issues                                  │  Linked issues  blocks PROJ-126 + Link    │
│ ≡ PROJ-131  Add SSO hint                  Low        │  Attachments  design.pdf                  │
│ ≡ PROJ-140  Audit log                     Low        │  [Comments*] [Activity] [All]             │
│ + Create sprint                                      │  ◉ A. Ito  Looks good. @K. Sato…          │
│                                                      │  [Write a comment…]             ⌘↵ Send   │
└──────────────────────────────────────────────────────┴───────────────────────────────────────────┘
```

**Left:** each non-closed sprint (name, dates, goal, count, estimate sum) then Backlog; drag issues between sections and reorder. **Sprint menu:** edit, start, complete (only if empty or issues move to a chosen destination), delete. **Right:** selected issue detail panel (reuses 8a.10). **States:** no sprints → Backlog only + "Create sprint"; completing a sprint → dialog with done/open counts and destination (next sprint / new sprint / backlog). **Responsive:** panel is a full-screen sheet under 1024 px. **Keyboard:** same lift/move model as the board; `s` starts the focused sprint.

## 8a.9 Timeline (`/p/[key]/timeline`)

```
│ [List] [Board] [Backlog] [Timeline*]   Zoom: [Day] [Week*] [Month] [Quarter]   Today   [+ New]   │
├────────────────────────────┬─────────────────────────────────────────────────────────────────────┤
│ Epics and issues           │  Dec 1        Dec 8         Dec 15        Dec 22        Dec 29     │
│ ▾ PROJ-10  Search          │  ┌───────────────────────────────┐                                  │
│    PROJ-124 設計書更新     │        ┌───────────────◆                                              │
│    PROJ-126 Index ranking  │              ┌──────────────┐   ╲ (blocks)                         │
│ ▸ PROJ-20  Onboarding      │                        ┌────────────────┐                           │
│   No epic                  │  ┌─────────┐                                                       │
│    PROJ-131 SSO hint       │                                                                     │
│ Unscheduled                │                                                                     │
│    PROJ-140 Audit log      │                                                                     │
└────────────────────────────┴─────────────────────────────────────────────────────────────────────┘
```

**Left pane (320 px):** epics collapsible with children, then issues without an epic, then an "Unscheduled" list; key, title, assignee. **Chart:** day/week/month/quarter zoom, today line, weekend shading, bars from `start_date` to `due_date`, milestone diamond for due-only, epic span derived from children, finish-to-start arrows; a blocker ending after the blocked start turns the arrow `--danger` + warning icon (no auto-reschedule). **Interactions:** drag bar to move, edges to resize (refuse `due < start`), drag from Unscheduled to set dates, drag from a bar handle to create a `blocks` link (cut-line item 2: otherwise create links in the detail panel). **States:** empty → "Add dates to issues to see a timeline"; loading → grid skeleton. **Responsive:** desktop only; below 1024 px show a notice + link to List. **Keyboard:** zoom with `+`/`-`, `t` jumps to today; bars are focusable and move by day/week with arrows.

**Implementation status (2026-12-03, UI pass):** the read view is shipped — zoom segmented (day/week/month/quarter), Today, weekend shading, today line, collapsible epics → children, non-epic rows, "Unscheduled" section, milestone diamonds, done/epic/child bar variants, row/bar → issue detail panel, narrow-screen fallback, `+`/`-`/`t` keys, SSE refetch. Layout is computed in the client component. **Not yet built:** drag-to-move/resize, drag-from-unscheduled, finish-to-start arrows + blocker warnings, arrow-key bar movement, and the `layoutGantt` pure-function extraction with snapshot/property tests (roadmap S7-02/03/05).

## 8a.10 Issue detail

**Side panel (480 px, from list/board/backlog):**

```
│ ▸ Task  PROJ-124   [In Progress ▾]                                  [⋯]                     │
│ システム設計書の更新                                                                        │
│ ────────────────────────────────────────────────────────────────────────────────────────── │
│ Description                                                                                │
│ ┌ rich text ─────────────────────────────────────────────────────────────────────────────┐ │
│ │ ## 背景                                                                                │ │
│ │ 既存の設計書を更新する…                                                                 │ │
│ └─────────────────────────────────────────────────────────────────────────────────────────┘ │
│ Sub-issues  ▓▓▓░░ 3/5                                                          + Add       │
│ Linked issues  blocks PROJ-126  relates PROJ-101                               + Link      │
│ Attachments  design.pdf  sketch.png                                                        │
│ [Comments*] [Activity] [All]                                                               │
│ ◉ A. Ito  2 min ago                                                                        │
│ Looks good. @K. Sato can you review?                                                       │
│ [Write a comment…]                                                              ⌘↵ Send    │
│ ── Properties ───────────────────────────────────────────────────────────────────────────── │
│ Assignee  ◉ K. Sato     Reporter ◉ A. Ito     Priority ▮ High     Estimate 3 pts           │
│ Sprint    Sprint 12     Labels design docs    Start Dec 1    Due Dec 8                     │
│ Parent    PROJ-10       Created Nov 20       Updated 2 min ago    External ↗              │
```

**Full page (`/browse/[issueKey]`):** same content in a two-column document — main column (description, sub-issues, links, attachments, comments/activity) max 880 px; properties column 280 px, sticky. Header shows back breadcrumb, type + key (click copies link), inline-editable title, status button with allowed transitions only, Watch toggle, and `⋯` menu (copy link, copy key, delete).

**Behavior:** every property edits inline and saves on blur/selection; a failed save reverts with a toast; `version` conflict shows "Someone else changed this issue" + Refresh that preserves the draft. Every write appends `issue_events`. **States:** loading skeleton, not-found (does not reveal existence), deleted (banner + restore for admins), read-only for viewers. **Responsive:** full page stacks properties under the description under 1024 px; side panel is full-screen. **Keyboard:** `e` edits title, `s` opens status menu, `w` watch, `Esc` closes panel.

## 8a.11 Spaces and page view

**Spaces list** mirrors the Projects list: key, name, access, page count, updated; `+ New space`.

**Space home / page view:**

```
│ ◧  Acme                                        ⌘K  Search…                   🔔3  ◉ KS      │
├────────────────┬───────────────────────────────────────────────────┬─────────────────────────┤
│ DOCS           │ Engineering / Architecture /                       │ On this page            │
│ ▾ Engineering  │ システム設計書の更新              [Normal | Wide]   │  背景                   │
│  ▾ Architecture│ Edited by K. Sato · 2 min ago · [design] [docs]    │  方針                   │
│    • 設計書    │ ─────────────────────────────────────────────────  │  データモデル           │
│    • API       │ ## 背景                                            │                         │
│  ▸ Runbooks    │ 既存の設計書を更新する…                            │ Backlinks (2)           │
│ ▸ Product      │                                                    │  PROJ-124               │
│ + New page     │ ## 方針                                            │  Onboarding checklist   │
│                │ …                                                  │                         │
│                │                                                    │ Comments (1)            │
│                │ [Write a comment…]                                 │  ◉ A. Ito   Nice.       │
└────────────────┴───────────────────────────────────────────────────┴─────────────────────────┘
   tree 280 px                reading 720 / 1040                   rail 280 px (collapsible)
```

- **Tree:** nested pages, drag to reorder/re-parent with cycle prevention, keyboard tree navigation; row menu: new child, rename, duplicate, move to space, copy link, delete. Move to another space rewrites the subtree in one transaction.
- **Document:** title inline, breadcrumbs, last edited by/when, tags, `⋯`; no separate edit mode (editable for Editors, read-only for Viewers); width toggle Normal/Wide; autosave with status text.
- **Comments:** at the end of the document column — comment cards (avatar, author, relative time, resolve) with one level of replies and an avatar composer; a failed save shows an inline error.
- **Rail:** outline from headings, backlinks with count, compact page comment entries (avatar, author, time, excerpt), attachments.
- **States:** first page → "Create the first page"; conflict → banner with Review/Overwrite; trashed → restore/permanent delete for admins; loading → title + paragraph skeletons.
- **Responsive:** rail moves below the document under 1280 px; tree becomes a drawer under 768 px; reading width full minus 24 px on mobile.
- **Keyboard:** `/` opens the slash menu, `Cmd/Ctrl+S` saves now, `Cmd/Ctrl+K` palette, tree arrows navigate. IME composition suppresses Enter actions.

## 8a.12 Search and command palette

**Palette (global, `⌘K` / `Ctrl+K`):**

```
┌ ⌘K ───────────────────────────────────────────────────────────────────────────────────────────┐
│ ⌕  設計                                                                              [All ▾]  │
├───────────────────────────────────────────────────────────────────────────────────────────────┤
│ Issues (1)                                                                                    │
│  ▸ PROJ-124  システム設計書の更新                          ● In Progress · K. Sato            │
│ Pages (2)                                                                                     │
│  ▤ システム設計書の更新                                    DOCS · edited 2 min ago            │
│  ▤ 設計レビューガイド                                      DOCS · edited yesterday            │
│ Quick actions                                                                                 │
│  + New issue        + New page        Go to Projects        Go to Spaces                       │
└───────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Search page (`/search`):** full-width search field + type filter (All/Issues/Pages) + project/space filter + assignee + updated-after; results grouped, with highlighted snippets from `body_text`; pagination. Empty input shows recent items; a key-shaped input jumps directly.

**States:** typing (debounce 150 ms, keep previous results dimmed), no results ("No matches for 設計 — try fewer characters" for one-character CJK), error, loading. **Responsive:** palette is a 640 px dialog, full-screen under 640 px. **Keyboard:** `↑/↓` move, `Enter` open, `Cmd/Ctrl+Enter` open in new tab, `Esc` close; group headers are not focusable.

## 8a.13 Notifications

```
│ Notifications                                              [Mark all read]   [Preferences]     │
│ (All) (Unread 3) (Mentions)                                                                   │
│ ● PROJ-124   K. Sato mentioned you in a comment                      2 min ago   [Open]      │
│ ● DOCS/設計書 A. Ito edited a page you watch                          1 hr ago    [Open]      │
│ ○ PROJ-128   Due tomorrow                                            3 hr ago    [Open]      │
│ ○ PROJ-124   You were assigned                                        yesterday   [Open]      │
```

- Unread = accent dot + medium text; read = muted. Group by day. Actions: mark read/unread, mark all read, open, unsubscribe from that issue (footer link in email too).
- **States:** empty → "You're all caught up"; loading skeleton; error retry. **Responsive:** single column; actions collapse into `⋯` under 640 px. **Keyboard:** `j/k` move, `Enter` open, `Shift+U` mark read.

## 8a.14 Project settings

```
│ PROJ · Settings                                                                              │
│ ┌ General ─────────────┬───────────────────────────────────────────────────────────────────┐  │
│ │ General              │ Name      [ Product website                          ]            │  │
│ │ Workflow             │ Key       [ PROJ ]         Estimate unit  (Points ▾)              │  │
│ │ Members              │ Access    (Private) (Everyone view) (Everyone edit)               │  │
│ │ Labels               │ Description [ … ]                                                 │  │
│ │ Danger zone          │ [Save changes]                                                    │  │
│ └──────────────────────┴───────────────────────────────────────────────────────────────────┘  │
```

- **Workflow:** status list (drag to reorder, category dropdown, color, initial radio) + transition matrix (rows from, columns to, "any" row, checkbox per cell, rules popover). No graph editor.
- **Members:** table of name/email/role with role select; last admin cannot be demoted by another project admin (instance admins can).
- **Labels:** create/rename/color/delete with usage counts.
- **Danger zone:** archive, permanent delete, restore from trash; AlertDialog with the project key typed or a confirm checkbox.
- **States:** saving, validation errors next to fields, read-only for non-admins, unsaved-changes guard. **Responsive:** section nav becomes a horizontal scroll or select under 768 px.

## 8a.15 Admin

**Layout:** section nav (Users, Settings, Imports) + panel. `/admin/settings` shows instance name, locale/timezone (read-only from env), allowed domains, "Send test email", version, health (database, worker heartbeat, queue depth, failed jobs 24 h, storage usage).

**Imports (4 steps):**

```
│ Admin / Imports                                                                              │
│  (1 Connect) ── (2 Discover) ── (3 Map) ── (4 Run)                                           │
│ ┌──────────────────────────────────────────────────┬───────────────────────────────────────┐ │
│ │ Source  (Confluence Cloud ▾)                     │ Summary                               │ │
│ │ Base URL  https://acme.atlassian.net             │ Spaces 3 · Pages 12,480               │ │
│ │ Email     admin@acme.com                          │ Macros 14 · Users 52                  │ │
│ │ API token  ••••••••••••                           │ Unmapped 2 macros                     │ │
│ │ [Test connection]                                 │ [Run dry run]   [Start import]        │ │
│ └──────────────────────────────────────────────────┴───────────────────────────────────────┘ │
```

- **Step 1 Connect:** masked token, test connection. **Step 2 Discover:** Confluence spaces with page counts and detected macros/links. **Step 3 Map:** target space, user overrides, version-history choice, dry run. **Step 4 Run:** progress (phase, processed/total, warnings), Cancel, then report + CSV/JSON download. Jira mapping (projects, statuses, estimates) is post-v1.
- **States:** connecting, error with actionable message (bad token vs unreachable host), running with live SSE, cancelled, failed, succeeded. **Responsive:** stepper becomes vertical on mobile; summary moves below the form.
- **Security:** the token field is `type=password`, never echoed, never in the URL; credentials are encrypted into `import_secrets` (Part III §7.7).

## 8a.16 Profile and preferences

```
│ Settings / Profile                                                                           │
│ ┌ Profile ─────────────┬───────────────────────────────────────────────────────────────────┐  │
│ │ Profile              │ Name      [ Ken Sato ]        Email  k.sato@acme.com (read-only)  │  │
│ │ Notifications        │ Avatar    ◉ [Upload]          Timezone  [Asia/Tokyo ▾]            │  │
│ │ Sessions             │ Language  (English) (日本語)   Theme     (System) (Light) (Dark)  │  │
│ │ Appearance           │ Density   (Comfortable) (Compact)                                 │  │
│ │                      │ [Save changes]                                                    │  │
│ └──────────────────────┴───────────────────────────────────────────────────────────────────┘  │
```

- **Notifications:** per event type, in-app on/off and email instant/digest/off.
- **Sessions:** current session highlighted, last seen/IP/user agent, "Sign out" per row, "Sign out everywhere".
- **Danger:** deactivate is admin-only; "Download my data" is not in v1.
- **States:** theme/density apply immediately and persist; language applies after save with a loading state; validation inline.

## 8a.17 Shared overlays

**Create issue dialog (global `c`):** Type, Project, Title, optional Description and Assignee; `Create`, `Create & open`, `Create another`. Enter in the title creates; `Cmd/Ctrl+Enter` creates and opens; Esc cancels; IME composition never triggers create.

```
┌ New issue ─────────────────────────────────────────────────────────────┐
│ Type [Task ▾]    Project [PROJ ▾]                                      │
│ Title [__________________________________________________________]    │
│ Description [__________________________________________________]      │
│ Assignee [Unassigned ▾]          [Create]  [Create & open]             │
└────────────────────────────────────────────────────────────────────────┘
```

**Bulk action bar (list):** `3 selected · [Status ▾] [Assignee ▾] [Priority ▾] [Label ▾] [Sprint ▾] [Delete] · Clear`. Actions apply only where valid; a failure summary lists skipped issues.

**Confirm dialog:** names the object, states the consequence, uses a verb ("Delete page"), danger variant by default for irreversible actions; soft delete offers Undo.

## 8a.18 State matrix

| Screen | Loading | Empty | No results | Error |
|---|---|---|---|---|
| Home | 3 skeletons | first-run actions | — | inline retry |
| Issue list | 8 skeleton rows | create issue | clear filters | retry banner |
| Board | column skeletons | drop hint per column | — | retry banner |
| Backlog | sprint skeletons | create sprint | — | retry banner |
| Timeline | grid skeleton | add dates hint | — | retry banner |
| Issue detail | skeleton | — | — | retry / not-found |
| Page | title + paragraph skeletons | create first page | — | retry / conflict banner |
| Search | dimmed previous | recent items | query hint | retry |
| Notifications | list skeleton | all caught up | — | retry |
| Admin imports | stepper + spinner | — | — | actionable error |
| Settings | form skeleton | — | — | field + toast |

## 8a.19 Responsive summary

| Width | Behavior |
|---|---|
| ≥ 1280 px | Full shell: sidebar, rails, 480 px panel |
| 1024–1279 px | Rails collapse below content; Gantt visible |
| 768–1023 px | Sidebar drawer; issue panel full-screen; Gantt notice instead of chart |
| 360–767 px | Single column; tables horizontally scroll with sticky key; create/quick actions in a bottom bar; reading usable |

## 8a.20 Keyboard map (global)

| Keys | Action |
|---|---|
| `⌘K` / `Ctrl+K` | Command palette / search |
| `c` | Create issue |
| `g h` / `g p` / `g s` / `g n` | Go Home / Projects / Spaces / Notifications |
| `/` | Focus filter (list) or slash menu (editor) |
| `j` / `k` | Move down / up in a list |
| `Enter` | Open focused item |
| `x` | Toggle selection |
| `Space` | Lift/drop in board, backlog, tree |
| `Esc` | Close overlay / cancel drag |
| `?` | Shortcut help |

Every shortcut is suppressed during IME composition.

## 8a.21 Acceptance criteria

- [ ] Every authenticated page uses the app shell from 8a.2; no page reinvents navigation.
- [ ] The four issue views share one header, filter bar, and create action; switching views preserves filters.
- [ ] The issue panel and full page render the same data and actions; the panel is keyboard-dismissable and restores focus.
- [ ] Every screen has the loading, empty, no-results, and error states listed in 8a.18.
- [ ] Responsive behavior matches 8a.19 at 360, 768, 1024, 1280 px in Playwright.
- [ ] Japanese layouts are tested on Home, list, board, issue detail, page, search, and dialog; no clipped text or broken wrap.
- [ ] Keyboard-only operation passes for list, board, backlog, tree, editor, palette, dialogs, and notifications.
- [ ] Product surfaces match these layouts and use the token roles for color, type, and spacing; inline layout values are implementation details, not new tokens.
