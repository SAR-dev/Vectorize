# Jira parity acceptance criteria — Increment 1

Status: Phase 1 deliverable, 2026-12-04. These ACs cover the flow-finish and UI-foundation slices
in `docs/jira-parity/gap-analysis.md` §6. They do not cover custom fields, worklogs, automation, or
the Jira importer.

## Conventions

- “Must” means blocking for the slice. “Should” can move to a follow-up only with a written note.
- Every AC needs an automated test at the lowest useful level; UI flows need a Playwright test.
- `NOT_FOUND` is the required response for inaccessible resources, never `FORBIDDEN`.
- English and Japanese are equal cases. Test long labels, IME, and both themes.
- A slice may add a primitive to `@app/ui`, but it may not add a second token system or raw values.

## JP-AC-01 — Create issue from anywhere

**Slice 1. Files:** `app-shell.tsx`, `new-issue-dialog.tsx`, `project-shell.tsx`, `command-palette.tsx`.

- On a project page, the header **Create issue** button and the `c` shortcut open
  `NewIssueDialog` directly with the current project selected. No project dropdown appears first.
- On a non-project page (Home, Projects, Search, Spaces), the same actions open the dialog with a
  project picker inside it. Choosing a project keeps the dialog open.
- Type, summary, status, assignee, and priority are editable; additional fields follow JP-AC-03.
- **Create another** keeps the dialog open with the project, type, and status preserved and clears
  the summary.
- `Cmd/Ctrl+Enter` creates; `Esc` closes; focus returns to the trigger.
- A viewer without create permission does not see the action, and the API rejects a direct call.
- EN/JA labels render without clipping at 1440, 768, and 390 px.

**Tests:** Playwright from Home and from List/Board/Backlog; authz integration test; Japanese
screenshot.

## JP-AC-02 — Issue continuity and project context

**Slice 1. Files:** `issue-detail-panel.tsx`, `issue-full-page.tsx`,
`browse/[issueKey]/page.tsx`, `project-shell.tsx`.

- The side panel exposes **Open full page** and **Open in new tab**, and both carry the originating
  view (`?from=list|board|backlog|home`) plus the active query/filter when applicable.
- `/browse/KEY` renders inside the project frame: project key/name, project nav, and a crumb
  `Projects / KEY / KEY-1`.
- Back and the crumb return to the originating view with its filters and selection intact. A deep
  link without `?from=` falls back to the project List.
- The panel and the full page share the same field component and the same allowed actions.
- A user without access gets `NOT_FOUND`; a deleted issue shows the restore path only to a user who
  can restore.
- EN/JA: long project names truncate, not overflow.

**Tests:** Playwright panel → full page → back from List, Board, and Backlog; authz integration test.

## JP-AC-03 — Issue detail fields

**Slice 2. Files:** `issue-detail-panel.tsx`, `issue-full-page.tsx`, new shared properties
component, `apps/web/messages/{en,ja}.json`.

- Panel and full page render the same fields: Summary, Reporter, Assignee, Priority, estimate,
  Sprint, Component, Fix version, Affects version, Parent/Epic, Created, Updated.
- “Title” becomes “Summary” in labels, column headers, and the detail input.
- The estimate label stays **Estimate** for now (decision for Increment 1); making it
  project-configurable is deferred.
- Viewers see read-only values; editors save inline; a failed save keeps the draft and shows an
  error; a version conflict shows the existing conflict banner.
- Created and Updated are rendered in the user locale/timezone, not as raw ISO strings.
- Japanese labels and values do not clip at 1440 and 768 px.

**Tests:** component test for the shared properties mapping; Playwright edit + conflict; Japanese
screenshot.

## JP-AC-04 — List row surfaces

**Slice 3. Files:** `issue-list-page.tsx`, new row-cell primitives in `@app/ui`.

- Status is a lozenge, not a `<select>`. Clicking it opens a menu/popover of allowed transitions.
- Assignee is an avatar plus name; clicking opens a member picker. Priority is an icon plus label;
  clicking opens a priority picker.
- No native `<select>` remains in an issue row after the slice.
- Selecting a value saves immediately; a failure reverts the cell and shows a toast.
- Keyboard: the cell is reachable by Tab/Enter, the menu is navigable, `Esc` cancels.
- Basic filters, advanced query, saved filters, bulk selection, and J/K navigation still work.

**Tests:** Playwright list edit and keyboard; `rg '<select' issue-list-page.tsx` returns no row
control; `pnpm design:audit`.

## JP-AC-05 — Board and backlog surfaces

**Slice 3. Files:** `board-page.tsx`, `backlog-page.tsx`, `@app/ui` card/row primitives.

- Board card: type icon, key, two-line title, priority icon, assignee avatar only, estimate, due,
  blocked indicator, and at most two labels.
- “Unassigned” text is not rendered on a card; the avatar slot is empty with an accessible label.
- Backlog row uses one visual style for status, assignee, estimate, and sprint; the row menu replaces
  stray chevrons.
- Board columns collapse by the existing responsive rules; key, title, status, and the primary
  action stay reachable on mobile.
- Drag, keyboard move, per-column create, card menu, quick filters, and WIP warnings still work.

**Tests:** Playwright board drag/keyboard and backlog reorder; screenshots at 1440 and 390; EN/JA.

## JP-AC-06 — Summary counts

**Slice 2. Files:** `p/[key]/page.tsx`.

- “Open” means `status.category !== "done"` and is defined in one shared helper (`isOpenIssue`).
- The stat card, priority breakdown, type breakdown, and team workload use the open set and label it
  “Open issues”.
- The status overview uses all issues and labels it “All issues”; its count pill matches the rows.
- The empty state renders when the count is zero, not only when the project has no issues.

**Tests:** unit test for the count helper; Playwright seeded project asserts the numbers agree.

## JP-AC-07 — Navigation cleanup

**Slice 4. Files:** `app-shell.tsx`, `project-shell.tsx`.

- `/dev/ui` is not in the product navigation; it remains reachable by URL.
- Each context has one Settings entry: global profile vs project/space settings do not duplicate.
- One project identity block remains: name, key, star, and switcher.
- Mobile navigation is a drawer; the primary action stays sticky.
- Keyboard `g` navigation still reaches every destination.

**Tests:** Playwright nav audit at 1440/390; snapshot of the nav items.

## JP-AC-08 — Timeline and dates

**Slice 4. Files:** `timeline-page.tsx`, date formatting helpers, issue date inputs.

- The month axis includes and labels the current month; the today line is labeled and visible when
  today is in range.
- Read views and date inputs follow the user locale. Japanese dates use the Japanese convention and
  do not clip.
- Dependency creation is either implemented as drag-to-link from a bar handle with a visible
  affordance, or recorded as an explicit v1 non-goal in `docs/limitations.md`. Do not claim it is
  done while it is panel-only. **Decision: v1 non-goal; links are created from the issue detail
  panel.**
- Native `<input type="date">` controls follow the browser locale; read dates follow the app locale.
- Drag, resize, keyboard move, unscheduled section, and conflict warnings still work.

**Tests:** Playwright timeline drag/resize and locale switch; unit test for date formatting.

## JP-AC-09 — Empty states and activity

**Slice 4. Files:** `issue-list-page.tsx`, `notifications/page.tsx`, `p/[key]/page.tsx`.

- Every empty state contains one clear action, not just descriptive copy.
- Summary “Recent activity” either reads issue events or is labeled as notifications; the label and
  the data source must agree.
- No empty state uses a gradient or an unrelated page-level action.

**Tests:** Playwright filtered-empty List and empty Notifications; visual check.

## JP-AC-10 — `@app/ui` migration for touched files

**All slices. Files:** touched TSX files, `packages/ui/src/components/`, `packages/ui/src/index.ts`,
`/dev/ui` gallery.

- A touched file uses `@app/ui` primitives for buttons, inputs, badges, cards, fields, dialogs, and
  menus. Raw `className="btn|input|badge|card|field"` is not added.
- Any missing primitive is added to `@app/ui`, mapped to existing tokens in `theme.css`, exported
  from `index.ts`, and shown in `/dev/ui` in light and dark.
- No new CSS variable namespace, no `--primary`/`--background` shadcn set, no raw hex/rgb/hsl.
- `apps/web/src/app/globals.css` shrinks or stays flat for the migrated area; it does not grow.
- `pnpm design:audit` passes.

**Tests:** `rg` check for raw classes in touched files; `/dev/ui` screenshot; `pnpm design:audit`.

## JP-AC-11 — Cross-cutting gate

Every slice must pass:

- [ ] Authorization test for every new or changed procedure, including a `NOT_FOUND` case.
- [ ] Mutations run in one transaction with their issue events/notifications.
- [ ] EN/JA catalog parity for new strings; Japanese text checked at 1440, 768, and 390 px.
- [ ] Keyboard path and reduced motion checked; axe shows no serious violations on touched pages.
- [ ] `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm design:audit`.
- [ ] Relevant Playwright flow, including the negative case.
- [ ] `docs/features.md`, `docs/limitations.md`, and the progress tracker updated.
- [ ] `graphify update .` run.

## Out of scope for Increment 1

- Custom fields and issue-type schemes (Increment 2).
- Worklogs, board configuration, agile reports, filter subscriptions, CSV (Increment 3).
- Automation, groups/issue security, public API, dashboards, notification digest (Increment 4).
- Jira Cloud importer (tracked in [`README.md`](README.md) and [`../deferred.md`](../deferred.md)).
