# UI audit: Jira-style flow and current problems

Status: draft audit, December 4, 2026. Reviewed on the mock server (`pnpm dev:mock`, `http://localhost:3000`)
with the seeded `DEMO` project, at 1440×900, light theme. No console or page errors appeared on any
page visited. Screenshots were taken with Playwright and kept outside the repo.

## 1. Goal

Vectorize should feel like Jira for issue work: a project shell, a board with an active sprint, a
backlog with sprint sections, a full issue view with a details sidebar, and a create-issue dialog
that is always one click away. Document-first pages (spaces) can stay as they are.

## 2. What is there now

| Screen | Route | What it shows today |
| --- | --- | --- |
| Project summary | `/p/DEMO` | Stat cards, status/priority/type bars, team workload, empty activity panel |
| List | `/p/DEMO/list` | Table with inline native selects, filters, quick add row, side panel on row click |
| Board | `/p/DEMO/board` | Three status columns, "Sprint health" card, sprint scope toggle |
| Backlog | `/p/DEMO/backlog` | One "Backlog" group with ranked rows and "Create sprint" button |
| Timeline | `/p/DEMO/timeline` | Day/Week/Month/Quarter zoom, unscheduled group, no bars (no dates set) |
| Issue full page | `/browse/DEMO-1` | Description editor, labels, links, attachments, comments, details column |

## 3. Problems, by priority

### P0: flow breaks from Jira

1. **Header "Create issue" does not create an issue inside a project.** On `/p/DEMO/board` the header
   button opened a "Projects" popover (listing `DEMO Demo project`) instead of the create dialog.
   Jira opens the create modal with the project, issue type, and summary fields. The page-level
   "Create issue" button works, so there are two buttons with different behavior.
2. **Full issue page loses project context.** `/browse/DEMO-1` shows the breadcrumb "Workspace", no
   project sidebar, and no project tabs. Jira uses `Projects / DEMO / DEMO-1` with the project
   navigation kept. The list side panel also has an "Open full page" link, so the two views do not
   match.
3. **No sprint lifecycle.** The board says "No active sprint. Create a sprint, then drag work into
   it." The backlog has only a "Create sprint" button and no sprint sections. Jira's core loop is:
   backlog sprint sections → Start sprint → board for the active sprint → Complete sprint. None of
   this is reachable from the seeded data, so the board and backlog cannot be checked end to end.
4. **Sprint scope toggle is ambiguous.** The board uses "No active sprint / All · 6" as a segmented
   control. Users cannot tell which issues are in the board view, and the label is unclear when no
   sprint exists.

### P1: layout and component quality

5. **Issue details are cramped.** On `/browse/DEMO-1`, Labels, Linked issues, Attachments, and
   Comments sit in four narrow columns. The comment editor is about 220px wide. Jira uses a
   two-column layout: description, activity, and comments on the left; details on the right.
6. **Issue detail is missing standard Jira fields.** The details column has Assignee, Priority,
   Estimate, Start date, Due date, Sprint, Component, Fix version, and Affects version. It has no
   Reporter, no Created/Updated timestamps, and no Parent or Epic link. Field labels also differ from
   Jira: "Title" should be "Summary", and "Estimate" should be "Story points" or a clearly labeled
   estimate.
7. **List table uses native `<select>` in every row.** Status, Assignee, and Priority are dropdowns
   drawn in every cell, which adds visual noise. Jira uses status lozenges and inline editing on
   click.
8. **Quick add row is off-balance.** The "+" icon sits alone under the table's first column, and the
   input runs the full width below it. It should be one aligned row inside the table footer.
9. **Board cards are sparse.** Cards show key, priority pill, title, and assignee text. Jira cards
   add a type icon, priority icon, labels, and an assignee avatar only. The "Unassigned" text
   adds noise to most cards.
10. **Backlog rows mix three status styles.** Status pills, assignee avatars, and the plain
    "Unassigned" text appear in the same row with different weights. The right-side "Backlog" text
    and chevron do not explain what they do.
11. **Summary numbers disagree.** The stat card says "4 Open issues", but the status overview header
    shows "6" and the "To Do / In Progress / Done" bars sum to 6. Users will ask which number is
    right. Define "open" once and label the count.
12. **Recent activity is empty despite seeded issues.** The seed creates issues but no activity
    events, so the panel always shows "No recent activity". Either seed events or label the panel
    as "Recent activity (events appear after changes)".

### P2: navigation and polish

13. **Two navigation layers repeat items.** The global sidebar has Home, Projects, Spaces,
    Notifications, Settings, Admin, Users, and Design system. The project sidebar repeats Settings.
    Jira has one app switcher and one project sidebar. "Design system" should not appear in the
    main product nav.
14. **Project switcher duplicates the header.** The project card, the star button, and the
    `<select>` all name the same project. Keep one.
15. **Timeline month axis is incomplete.** The header shows "Nov" over the chart, and the
    "Today" line falls in December with no Dec label. Show the month of today on the axis.
16. **Sidebar height (to verify).** In the full-page screenshot of `/p/DEMO`, the left sidebar
    background ends at the 900px viewport height while the content continues below. Confirm whether
    the sidebar is `100vh` without scrolling.
17. **Date inputs use the browser's default format.** Start and due dates show `mm/dd/yyyy`. The
    seeded content is Japanese, and the locale setting is `en`. Confirm the expected format for
    `ja` users.

## 4. Suggested order of work

1. Fix the create-issue entry point (P0-1) and the full issue page project context (P0-2). These
   are small and make every other flow testable.
2. Add sprint creation and start/complete to the backlog and board (P0-3), with a seed that includes
   one active sprint. Then fix the scope toggle (P0-4).
3. Rework the issue detail layout and fields (P1-5, P1-6). Use the `ui-polish` and
   `design-system-review` skills, since this changes visual structure.
4. Clean up list rows, board cards, and backlog rows (P1-7 to P1-10).
5. Fix the navigation and polish items (P2).

Each change must keep the token contract in `packages/ui/src/tokens.css`. Japanese text must be tested
on the issue detail and list pages. Run `pnpm design:audit` and `pnpm test:e2e:mock` after each step.

## 5. Model recommendation

For this UI rework, use `opencode-go/claude-haiku-5-5`. It costs $0.10 input and $0.50 output per
million tokens, and it handles React/Tailwind layout and multi-file edits well. Use
`opencode-go/hy4-flash` ($0.07 / $0.28) only for mechanical edits, such as renaming labels or
removing a nav item.
