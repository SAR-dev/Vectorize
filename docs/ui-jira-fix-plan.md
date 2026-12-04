# Plan: fix the UI and make the flow Jira-like

Status: proposed, December 4, 2026
Inputs: [`docs/ui-audit-jira-flow.md`](ui-audit-jira-flow.md) (problems found on the mock server),
[`docs/features.md`](features.md) (shipped behavior), [`docs/ui-guide.md`](ui-guide.md) (UI contract).

> Spec references such as `06` and `8a.*` pointed to the removed `docs/plan/` set. The testable
> acceptance criteria now live in [`docs/jira-parity/acceptance-criteria.md`](jira-parity/acceptance-criteria.md);
> the code-level gap list is in [`docs/jira-parity/gap-analysis.md`](jira-parity/gap-analysis.md).

## 1. Principle

The spec already describes a Jira-like product. The UI does not yet match it. This plan closes that
gap screen by screen, using the approved layouts as the target. It does not invent new behavior.
If a step needs a behavior the spec does not describe, stop and update the spec first (AGENTS.md).

Non-goals: document-first spaces and pages, the Confluence importer, the design token values, and
new colors, spacing, or z-index values.

## 2. Target flow (what "Jira-like" means here)

1. Global `c` and the header **Create issue** open the create dialog with the project preselected
   (spec 06, create issue dialog). Inside a project, nothing else opens.
2. **List:** a dense table with lozenge status, inline edit on click, grouping, and a quick-add row
   inside the table footer (8a.6).
3. **Board:** the active sprint is the default scope. Columns are statuses, with a sprint header
   showing dates and done/total counts. Drag and keyboard move (8a.7).
4. **Backlog:** sprint sections first, then Backlog. Start and complete sprint dialogs (8a.9,
   spec 06 sprints).
5. **Issue detail:** side panel from any view. Full page at `/browse/KEY` keeps the project
   breadcrumb and shell, with a two-column document (8a.10).
6. **Timeline:** dated bars and a month axis that includes today (8a.9 timeline).

## 3. Phases

Each phase ends with the checks in section 5. Phases are ordered so the flow can be tested before
the visuals change.

### Phase 1: entry points and context (P0)

Goal: every route a Jira user takes lands in the right place with the right context.

| Task | Fix | Files | Spec |
| --- | --- | --- | --- |
| 1.1 | Header **Create issue** opens `NewIssueDialog` with the current project preselected; on non-project pages, show the project picker inside the dialog instead of a popover | `apps/web/src/components/app-shell.tsx`, `apps/web/src/components/new-issue-dialog.tsx` | 06 create dialog; 8a.20 `c` |
| 1.2 | Full issue page keeps project shell and breadcrumb `Projects / DEMO / DEMO-1` | `apps/web/src/app/(app)/browse/[issueKey]/page.tsx`, `issue-full-page.tsx` | 8a.10 header |
| 1.3 | "Open full page" from the side panel goes to the same content; panel and page render the same actions | `list/issue-detail-panel.tsx`, `issue-full-page.tsx` | 8a.10 (AC: same data and actions) |
| 1.4 | Board and backlog `Create issue` buttons use the same dialog as 1.1 | `board/board-page.tsx`, `backlog/backlog-page.tsx` | 06 quick-create |

Acceptance:
- From any project page, one click on the header or `c` opens the dialog with the project set.
- `/browse/DEMO-1` shows the project shell and a breadcrumb that links back to the project.

### Phase 2: sprints (P0)

Goal: the board and backlog work end to end with seeded data.

| Task | Fix | Files | Spec |
| --- | --- | --- | --- |
| 2.1 | Backlog renders one section per non-closed sprint, then Backlog | `backlog/backlog-page.tsx` | 06 backlog; 8a.9 |
| 2.2 | Sprint menu: edit, start, complete, delete. Start dialog: name, goal, dates (default today + 14 days). Only one active sprint | `backlog/backlog-page.tsx`, new sprint dialog component, `packages/core` sprint rules | 06 start/complete sprint |
| 2.3 | Complete dialog shows done/open counts and destination (next sprint, new sprint, backlog) | new dialog component | 06 complete sprint |
| 2.4 | Board scope toggle: `Active sprint / All issues`. Default active sprint if one exists, else All. Label the header with sprint name and dates | `board/board-page.tsx` | 06 board; 8a.7 |
| 2.5 | Seed one planned sprint and one active sprint in `packages/db` seed so the flow is testable | `packages/db` seed | 09 roadmap (test data) |

Acceptance:
- With no sprints, backlog shows Backlog only with "Create sprint". Starting a sprint moves it to
  the board header. Completing it asks where open issues go.
- Sprint rules run in `packages/core`, not in the web app (AGENTS.md layout rules).

### Phase 3: issue detail layout and fields (P1)

Goal: the issue view matches the two-column document in 8a.10.

| Task | Fix | Files | Spec |
| --- | --- | --- | --- |
| 3.1 | Full page: main column (max 880 px) with description, sub-issues, links, attachments, activity and comments; properties column 280 px sticky | `issue-full-page.tsx` | 8a.10 |
| 3.2 | Header: breadcrumb, type and key (click copies link), inline title, status button showing only allowed transitions, Watch, `⋯` menu | `issue-full-page.tsx`, `issue-detail-panel.tsx` | 8a.10 |
| 3.3 | Properties: assignee, reporter, priority, estimate (labelled per project setting), sprint, labels, start and due, parent or epic, created and updated | `issue-detail-panel.tsx` (shared fields component) | 06 detail view |
| 3.4 | Rename "Title" to "Summary" in labels and columns (Jira term) | `apps/web/messages/en.json`, `ja.json` | 06 fields |
| 3.5 | Extract one shared properties component used by panel and full page so they cannot drift | new file under `list/` or `components/` | 8a.10 AC |

Acceptance:
- Panel and full page show the same fields and actions (checked by a shared test).
- Japanese labels do not clip at 1440 px and 768 px (8a.AC Japanese layouts).

### Phase 4: lists, cards, and rows (P1)

| Task | Fix | Files | Spec |
| --- | --- | --- | --- |
| 4.1 | List: lozenge status, avatar + name for assignee, priority icon; inline edit opens a popover on click, not a native select in every row | `list/issue-list-page.tsx` | 06 list; 8a.6 |
| 4.2 | List: quick-add row inside table footer, aligned with the key column | `list/issue-list-page.tsx` | 06 quick-create |
| 4.3 | Board card: type icon and key, two-line title, priority icon, assignee avatar (no "Unassigned" text), estimate, due, max two labels | `board/board-page.tsx` | 8a.7 card |
| 4.4 | Backlog rows: one style for status, assignee, and sprint column; move the row chevron to a menu | `backlog/backlog-page.tsx` | 8a.9 |
| 4.5 | Board and list columns collapse under 1024 px per the responsive rules | both | 8a.6, 8a.7 |

Acceptance:
- No native `<select>` appears in list rows. Inline edit saves on selection and reverts with a toast on failure.

### Phase 5: summary, timeline, navigation (P2)

| Task | Fix | Files | Spec |
| --- | --- | --- | --- |
| 5.1 | Define "open" once. Stat card and status overview use the same count and label | `apps/web/src/app/(app)/p/[key]/page.tsx` | 06 summary |
| 5.2 | Activity panel: seed events, or show "events appear after changes" | `packages/db` seed, summary page | 8a.3 |
| 5.3 | Timeline month axis includes the current month; today line labelled | `timeline/timeline-page.tsx` | 8a.9 timeline |
| 5.4 | Remove "Design system" from the main product nav (keep it at `/dev/ui`) | `apps/web/src/components/app-shell.tsx` | 8a.2 chrome |
| 5.5 | Remove duplicate Settings from the project nav when shown globally, or keep one | `components/project-shell.tsx` | 8a.2 |
| 5.6 | Keep one project identity block: name, key, star, switcher | `components/project-shell.tsx` | 8a.2 |
| 5.7 | Confirm project sidebar height and scroll behavior (audit item 16) | `project-shell.tsx`, layout CSS | 8a.2 |

Acceptance: one project switcher, one Settings entry, summary numbers match their labels.

## 4. Order and dependencies

```
Phase 1 (entry points) ──► Phase 2 (sprints) ──► Phase 3 (issue detail)
                                                        │
                                                        ▼
                                  Phase 4 (lists, cards) ──► Phase 5 (summary, nav)
```

Phase 1 comes first because every later check starts from the create and open flows. Phase 3
depends on the shared properties component (3.5), which should land before 4.1 so the list and the
detail view use the same field editors.

## 5. Verification

Run after every phase:

- `pnpm typecheck`, `pnpm test`, `pnpm lint`
- `pnpm design:audit` and the `design-system-review` skill (required for visual work)
- `pnpm test:e2e:mock`. Extend `e2e/mock.spec.ts` for: header create opens the dialog with the
  project set; start and complete a sprint; open the full page from the panel; inline status edit
  from the list.
- Keyboard pass for list, board, backlog, and dialogs (8a.AC).
- Japanese text on list, board, issue detail, and dialogs (AGENTS.md "Always").
- Authorization test for every new procedure, such as start and complete sprint, with NOT_FOUND
  for users without access.
- Screenshots of each route at 1440 px and 768 px, compared with the audit set.

When behavior changes, update `docs/features.md` or `docs/ui-guide.md` in the same change
(AGENTS.md). The Timeline "Implementation status" line in 8a.9 must reflect the work done.

## 6. Model and effort

- Phases 1, 2, and 5 are mostly logic and wiring. Use `opencode-go/claude-haiku-5-5`
  ($0.10 in / $0.50 out per million tokens) for good quality at low cost.
- Phases 3 and 4 are layout work. Use the same model with the `ui-polish` skill loaded.
- Use `opencode-go/hy4-flash` ($0.07 / $0.28) for mechanical renames (task 3.4) and seed updates.

## 7. Risks and decisions needed

1. **Estimate type.** The spec says points or hours per project. The UI shows one "Estimate" field.
   Decide the project setting before 3.3.
2. **Sprint completion with open issues.** The spec requires a destination. Decide the default
   (backlog is the safe choice).
3. **Live updates during drag.** SSE refetch can reorder cards mid-drag. Pause refetch while a drag
   is active.
4. **Scope.** Phases 1 to 2 alone remove the main Jira mismatches. Phases 3 to 5 are polish that
   can ship separately.

Questions for you before starting:
- Should Phase 1 and Phase 2 ship first as one release, or each on its own?
- Is the estimate in points or hours for the demo project?
