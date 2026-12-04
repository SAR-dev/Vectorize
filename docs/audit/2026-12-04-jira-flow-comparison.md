# Jira flow comparison and UI fix list — 2026-12-04

Status (2026-12-04): **implemented on `feat/ui-flow-rebuild`.** The UX-01–UX-19
tracker is in [`2026-12-04-ui-progress.md`](./2026-12-04-ui-progress.md). Remaining
acceptance gaps are recorded in §9 below.

Scope: Vectorize `v0.3.4` at `f150b56`, compared with current Jira Cloud flows
(For you, space navigation, Summary, List, Board, Backlog, Timeline, work item view).
The visual pass is not the problem being addressed here. The problem is information
architecture and task flow.

## 1. Method

- Captured the current app at 1440×1000 and 390×844 in light and dark
  (`screenshots/responsive/`, `screenshots/responsive-dark/`).
- Walked every route currently under `apps/web/src/app/(app)`.
- Compared with the current Jira Cloud documentation:
  - [For you](https://support.atlassian.com/jira-software-cloud/docs/what-is-the-for-you-page/)
  - [Summary view](https://support.atlassian.com/jira-software-cloud/docs/what-is-the-summary-view/)
  - [What is the list?](https://support.atlassian.com/jira-software-cloud/docs/what-is-the-list-view/)
  - [Use your Scrum backlog](https://support.atlassian.com/jira-software-cloud/docs/use-your-scrum-backlog/)
  - [View a work item](https://support.atlassian.com/jira-software-cloud/docs/view-a-work-item/)
  - [New Jira navigation](https://www.atlassian.com/blog/jira/your-teams-are-getting-better-navigation-in-jira-cloud)
- Treated Jira as a **flow benchmark**, not a feature checklist. Several Jira behaviours
  should not be copied because the product brief is calmer and smaller.

## 2. Executive verdict

The current UI looks more polished than it did, but it still behaves like a collection of
pages with tabs rather than a work system. Three structural mistakes cause most of the
"not practical" feeling:

1. **A project has no home.** Clicking a project always lands on the raw List. There is no
   Summary screen, so the first question ("what is happening in this project?") has no answer.
2. **Home is a dashboard, not an inbox.** It shows a greeting, recent pages, and recent
   activity. It does not let the user act on what needs attention now.
3. **Navigation does not switch context.** The sidebar is a flat list of projects; the project
   sections are horizontal tabs inside the page. Jira uses a dedicated project sidebar, so the
   user always knows which project they are in and can move between its sections without
   scrolling back to the top.

Two more screens are not usable as primary workflows yet:

- **Backlog** is a read-only card list with a permanent "create sprint" form. It is not a
  planning surface.
- **Board** has no sprint header, quick filters, view settings, or card menu. Every card carries
  a "Move to…" select, which is a demo affordance, not a board affordance.

## 3. Page-by-page comparison

Severity: **P0** = breaks the core flow; **P1** = makes daily work slow; **P2** = polish.

| Page | Jira Cloud flow | Vectorize now | Practical gap | Severity |
|---|---|---|---|---|
| **Global home** | "For you": recommended work, assigned to me, starred, worked on, viewed. Cards are actionable; work opens in a side panel without losing the list. | Greeting, "My open issues" (only assigned), recent pages, recent activity. Empty state dominates the page when nothing is assigned. | Cannot see due-soon work, mentions, starred items, recently touched work, or recommended next steps. The page is passive and does not answer "what should I do now?". | **P0** |
| **Global navigation** | Collapsible global sidebar plus a contextual project sidebar. Global "Create" is always available. Recent/starred items and app switching are first class. | One sidebar for workspace nav, a flat project list, and system links. Project sections are content-level tabs. Search is a top-bar button. | No contextual project nav. No global Create. No recent/starred. The user cannot tell whether they are in a project, a space, or the workspace. | **P0** |
| **Projects directory** | Directory with search, recent/starred, categories, owners, templates, and a clear "Create project" entry. Clicking a project opens its Summary. | Table of all projects with search and access filters. Clicking opens List. | Fine for a small team, but it skips the project home. No starred/recent, no owner/type, no quick actions. | **P1** |
| **Project entry (`/p/[key]`)** | Project Summary: overview cards (created/updated/completed/due soon), status overview, recent activity, priority breakdown, types of work, team workload, work progress. | **No route exists.** `/p/[key]` is not a page; every project link goes to `/p/[key]/list`. | The project has no "where are we?" view. This is the single largest flow gap. | **P0** |
| **Project navigation** | Dedicated project sidebar with Summary, Board, Backlog, Timeline, Reports, List/Issues, Settings. Project avatar switches project. | Four horizontal tabs (List, Board, Backlog, Timeline). Workflow settings and Trash live as buttons in the List header. Settings pages have no shared section nav. | Tabs scroll away; settings/trash feel like list tools; no project switcher; no Reports/Summary. | **P0** |
| **List** | Saved-view surface: view sidebar, search/filter builder, configurable columns, inline edit, row selection/bulk edit, side-panel preview, keyboard J/K. | Query text box with Apply/Clear, saved-filter chips, group-by select, fixed table, side panel. | The advanced query syntax is the primary filter UI; it is not discoverable. No column config, few inline edits, no view switcher, no J/K navigation. | **P1** |
| **Board** | Sprint header with dates/goal/completion, quick filters, assignee/epic filters, view settings, swimlanes, per-column create, card menu, drag with transition rules. | Scope toggle, columns, cards, drag, and a "Move to…" select on every card. No sprint header or quick filters. | Does not show sprint health or let the user filter quickly. Per-card selects clutter the board. No per-column create or card menu. | **P0** |
| **Backlog** | Sprint and backlog sections; create at the bottom of a section; drag to rank and assign to sprints; inline edit; epic/version panels; sprint capacity and start/complete actions. | Card sections for sprints and backlog. A permanent "sprint name + Create sprint" form sits above them. No drag/reorder, no section-level create, no epic/version panels, no capacity. | Planning cannot be done here. It reads like a sprint settings page, not the place where a team grooms and commits work. | **P0** |
| **Timeline** | Toolbar with view settings, today, zoom, dependency creation, inline create; draggable/resizable bars; progress and dependencies. | Zoom, today, weekend shading, epics/children, unscheduled section, issue panel. Drag/resize/dependencies are documented as not built. | Read-only planning. Better than Board/Backlog, but cannot actually schedule. | **P1** |
| **Issue detail (panel)** | Opens from list/board/backlog; keeps context; fields in the right rail; transitions, comments, links, attachments; can open full page. | 480 px panel with a top field grid, description, comments/activity tabs. **No "open full page" action.** | The panel is a dead end. Users cannot escalate to the full issue without copying the URL. Field layout is form-like rather than a work item. | **P0** |
| **Issue detail (full page)** | Main content plus sticky right context rail; activity, links, child items; breadcrumbs back to project; share/watch/actions. | Two-column page with description/links/comments and a right field rail. Breadcrumb returns to List. Top bar does not show project context on `/browse/[issueKey]`. | Full page works but loses the project shell; path back is List, not the view the user came from. | **P1** |
| **Create issue** | Global Create action from anywhere; compact dialog; "Create another" checkbox; more fields expandable; defaults from the current view. | Dialog available only from List/Board headers. Type, title, status, assignee, priority. Meta/Ctrl+Enter creates and opens. | Cannot create from Home, Backlog, or a space. No "Create another" checkbox. No description, labels, sprint, or dates. | **P1** |
| **Search** | Global search/palette plus full search with Basic/Advanced (JQL), recent items, saved filters. | Search page with debounced query and filters (type, project, space, assignee, updated). Command palette exists. | Works, but behaves like a form. No recent/starred, no saved views, no basic/advanced distinction. | **P2** |
| **Notifications** | Inbox with tabs/filters, mentions, read state, bulk actions. | List with read state. | Functional but not a triage surface. Lower priority than project/home/backlog. | **P2** |
| **Spaces** | Jira has Spaces/Projects; Confluence has Spaces. This product intentionally combines both. | Card grid of spaces, space home with page tree, page editor, settings. | The concept is sound, but the global sidebar treats spaces and projects identically. There is no clear "I am in a knowledge space" context or switcher. | **P1** |
| **Settings/admin** | Project settings and instance admin have persistent section nav. | Forms with ad-hoc previous/next buttons; project settings are separate pages reached from List. | Settings discoverability is poor. Belongs in the project sidebar. | **P2** |

## 4. Where the current flow is actively wrong

1. **Project entry is List, not Summary.**
   `apps/web/src/app/(app)/p/[key]/page.tsx` does not exist. The sidebar, projects table,
   breadcrumbs, and post-action links all point to `/p/[key]/list`. A user enters a project in
   the middle of a table and never sees its purpose, status, owner, or recent activity.

2. **The project has no persistent frame.**
   The four tabs live in page content (`issue-list-page.tsx`, `board-page.tsx`,
   `backlog-page.tsx`, `timeline-page.tsx`). They are duplicated four times and disappear when
   the page scrolls. Settings and Trash are buttons in the List header, which makes them look
   like list features rather than project administration.

3. **Home cannot be used to start work.**
   `apps/web/src/app/(app)/page.tsx` only queries issues assigned to the current user, recent
   pages, and notifications. There are no tabs, no due-soon/mention sections, no starred
   projects/spaces, no recently viewed items, and no actions on rows. When the seeded user has
   nothing assigned, most of the page is an empty state.

4. **The issue panel is a dead end.**
   `issue-detail-panel.tsx` has no link to `/browse/[issueKey]`. The user can open a panel,
   read it, and close it, but cannot continue to the full issue without editing the URL.
   The full page also loses the project shell, so "back" is ambiguous.

5. **Backlog is not a planning surface.**
   The permanent sprint-name form at the top of `backlog-page.tsx` is the wrong hierarchy.
   Jira puts "Create sprint" at the end of the backlog section, and the primary backlog actions
   are create-at-section, rank, and move into a sprint. The current layout cannot rank or
   schedule work.

6. **Board hides sprint health.**
   There is no active-sprint header with dates, goal, completion, or capacity. The only scope
   control is a toggle. The "Move to…" select on every card makes the board look unfinished.
   Jira uses drag plus a card menu and per-column create.

7. **Filtering is power-user-first.**
   The List header presents a free-text query language with an Apply button. Jira's default is
   a basic filter builder; JQL is the advanced path. Our first-time user has to learn syntax to
   answer "show me my open bugs".

8. **Navigation mixes two content models.**
   Projects and Spaces share the same sidebar list. The project tab row only exists inside a
   project, and spaces have a different pattern. The user cannot tell which context the current
   page belongs to from the chrome alone.

## 5. Fix list

### P0 — restore the core flow before more visual work

| ID | Fix | Rebuild? | Acceptance |
|---|---|---|---|
| **UX-01** | **Project shell + project sidebar + `/p/[key]` Summary.** Add `p/[key]/page.tsx`; make `/p/[key]` the default project entry. Introduce a project layout with context header (key, name, access), sidebar nav (Summary, List, Board, Backlog, Timeline, Settings, Trash), and project switcher. Update every project link from `/list` to `/p/[key]`. | **Yes, new layout** | Clicking a project opens Summary. Every project section keeps the same frame. Settings/Trash are in the project nav. Mobile uses a drawer. |
| **UX-02** | **Rebuild Home as "For you".** Tabs/sections: Assigned to me, Due soon/overdue, Mentions, Starred, Worked on, Viewed. Rows are actionable (open panel, change status, assign to me, open full page). Keep recent pages and activity as secondary sections. | **Yes, rebuild** | A user can start their day, triage mentions, and resume work without opening Projects. Empty states are per-section, not one giant box. |
| **UX-03** | **Fix issue-detail continuity.** Add "Open full page" and "Open in new tab" to the side panel. Preserve return target (`?from=list|board|backlog|home`) and project context on `/browse/[issueKey]`. Full page gets a project crumb and a back link to the originating view. | No, targeted | Panel → full page → back returns to the original view with filters/selection intact. |
| **UX-04** | **Rebuild Backlog as a planning surface.** Sprint sections and Backlog section; create-at-section; drag to rank and move between sections; inline edit summary/assignee/estimate/priority/parent; sprint header with dates, goal, count, points, capacity and Start/Complete menu. Remove the permanent top "create sprint" form. | **Yes, rebuild** | A team can groom and commit a sprint without leaving the page. Keyboard and pointer both work. |
| **UX-05** | **Board header and card actions.** Add active-sprint header (name, dates, goal, done/total, points), quick filters (only my issues, recent, priority), view settings (density/card fields), per-column create, and a card menu (open, assign to me, move to, copy key/link). Remove the per-card "Move to…" select; keep drag and keyboard move. | **Yes, page-level** | The board shows sprint health at a glance and can be triaged with one click. Cards are no longer cluttered. |
| **UX-06** | **Global Create + project switcher.** Put a primary Create button in the global chrome and a project/space switcher in the context sidebar. Create dialog remembers the current project. | No | Create is reachable from Home, List, Board, Backlog, Timeline, and a space. Project switch takes one click. |
| **UX-07** | **Projects directory → project launcher.** Add starred/recent, owner/type/access, and open to Summary. Keep the table for "All projects" but make the default tab Recent/Starred. | Partial | The directory answers "where was I?" before "show me all 52 rows". |

### P1 — make daily work fast

| ID | Fix | Rebuild? | Acceptance |
|---|---|---|---|
| **UX-08** | **List: generated filters + saved views.** Replace the always-visible query syntax with a Basic filter bar (Status, Assignee, Type, Priority, Label) and an "Advanced query" disclosure. Add column chooser, inline edit for status/assignee/priority/dates, J/K row movement, and a view sidebar (All work, My work, Recently viewed, Saved views). | **Yes, page-level** | A new user can filter without syntax. A power user can still use the query. Columns and saved views persist per user. |
| **UX-09** | **Timeline interactions.** Drag to move, edge-drag to resize, drag from Unscheduled, create dependency links, and warn when a blocker ends after the blocked start. | No | Timeline is a planning tool, not a read-only chart. |
| **UX-10** | **Create issue completion.** Add "Create another" checkbox, description, labels, sprint, dates, and a "More fields" section. Open the same dialog from global Create. | No | Consecutive issue entry works. The first issue is still ≤ 2 fields. |
| **UX-11** | **Search as a work finder.** Add recent/starred, saved searches, project/space grouping, and a Basic/Advanced (query) toggle. Remove the explicit Apply step; run on change/Enter. | Partial | Search feels like the command palette's full-page counterpart. |
| **UX-12** | **Notifications inbox.** Add tabs (All, Mentions, Assigned), unread filtering, mark-all-read, and inline open. | No | Notification triage has an end state. |
| **UX-13** | **Space context shell.** Give a space its own sidebar (Home, Pages, Settings) and a space switcher, matching the project shell. Make Projects vs Spaces explicit in the global sidebar. | **Yes, layout** | The user always knows whether they are in a project, a space, or the workspace. |
| **UX-14** | **Settings navigation.** One section nav per project/space; move Workflow, Fields, Members, and Trash into it. | No | Settings are discoverable and never appear as List toolbar buttons. |

### P2 — consistency and polish

| ID | Fix |
|---|---|
| **UX-15** | Standardise page header: breadcrumb, title, metadata, primary action, overflow menu. Remove the duplicated header markup from each project view. |
| **UX-16** | Define per-page empty/loading/error states. Every empty state needs one clear action, not just a sentence. |
| **UX-17** | Mobile: project nav drawer, sticky primary action, board/backlog full-screen sheets, and no horizontal page scroll. |
| **UX-18** | Keyboard map: `c` create, `g` navigation, `j/k` rows, `[` sidebar, `?` shortcuts; document it in the command palette. |
| **UX-19** | Density and card fields: one `data-density` setting shared by List, Board, and Backlog; card fields configurable once. |

## 6. Recommended order

Do not start with another visual pass. The first slice should change the skeleton.

1. **Slice 1 — project skeleton (UX-01, UX-07, UX-14).** New project layout, sidebar, Summary
   route, links, settings nav. This unlocks everything else.
2. **Slice 2 — work inbox (UX-02, UX-06, UX-03).** For you, global Create, and issue continuity.
3. **Slice 3 — planning (UX-04, UX-05, UX-09).** Backlog rebuild, board header, timeline actions.
4. **Slice 4 — finding work (UX-08, UX-11, UX-12).** List builder, search, notifications.
5. **Slice 5 — space shell and polish (UX-13, UX-15–19).**

Slices 1–2 are the minimum for the UI to feel practical. Slices 3–4 make it competitive
with Jira for daily use; slice 5 is refinement.

## 7. What not to copy from Jira

- Do not make JQL syntax the default filter UI. Keep it behind "Advanced".
- Do not copy Jira's density, enterprise admin surfaces, app-switcher clutter, or multi-product
  navigation. The product is calm and document-first.
- Do not copy the full field catalog. Show the five fields that matter; everything else belongs
  behind "More fields".
- Do not copy Jira's notification spam. Keep the calm defaults and per-user preferences.
- Do not copy AI/agent surfaces in v1. They are out of scope and would add a second navigation
  model.

## 8. Success test

After slices 1–2, a new user should be able to:

1. Land on Home and see what is assigned, due, mentioned, and recently worked on.
2. Create an issue from anywhere.
3. Open a project and understand its status before seeing a table.
4. Open an issue from List/Board/Backlog, read it, open the full page, and return to the exact
   view they came from.

If any of those four fails, the flow is still wrong regardless of how polished the page looks.

## 9. Implementation status — 2026-12-04

The fix list has been implemented and pushed on `feat/ui-flow-rebuild`. All nineteen tracker
items are marked complete, but three acceptance details should stay visible:

- **UX-03 is partial.** The issue panel now has “Open full page” and “Open in new tab”, but those
  links do not carry the originating view (`?from=list|board|backlog|home`). The full-page
  breadcrumb always returns to List, so filters/selection are not preserved yet.
- **UX-09 is partial.** Timeline drag-to-move, resize, keyboard movement, dependency arrows, and
  blocker warnings are implemented. Dependency creation still happens in the issue detail panel,
  not by dragging from a bar handle.
- **UX-16 is partial.** `EmptyState` is now used broadly and the legacy gradient empty surface is
  gone. A few empty states still rely on the page-level action instead of putting the action in
  the empty state itself (for example List filtered-empty and Notifications).

These are follow-up polish/continuity items, not missing screens. The project shell, Home, List,
Board, Backlog, Timeline, issue panel/full page, Search, Notifications, Spaces, and Settings are
all present and connected.
