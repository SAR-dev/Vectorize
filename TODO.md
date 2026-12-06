# TODO: Full UI refactor

Goal: one styling system (Tailwind 4 + shadcn/ui on the Radix base), with
`packages/ui/src/tokens.css` as the single source of values. No behavior changes unless a phase says
so. Rules live in `docs/ui-guide.md`; shadcn setup is in `apps/web/components.json` and
`packages/ui/src/theme.css`.

## Starting point (measured)

- 119 TSX files and 43 pages in `apps/web`.
- `apps/web/src/app/globals.css`: 5,975 lines of hand-written classes.
- Legacy classes: `btn` ~179 uses, `input` ~100, `card` ~197, `badge` ~58, `segmented` 11, `toolbar` 10.
- Raw `<table>` in 8 files. Inline `style={{}}` in 177 places.
- `packages/ui`: 18 primitives. shadcn table pilot is on `feat/shadcn-ui`.

## Rules for every phase

- Each phase merges to `develop` only after its gates pass.
- No database or migration changes. No API changes unless a phase says so.
- Every page change includes a before/after screenshot comparison (light and dark, 1440 and 390 px).
- Rollback is a revert of that phase's commits.
- Gates: `pnpm typecheck`, `pnpm lint`, `pnpm design:audit`, `pnpm boundaries`, `pnpm build`,
  `pnpm test`, `pnpm test:e2e:mock`.

## Phase 0: Baseline and safety net

- [x] Create `refactor/full` from `develop`
- [x] Capture light and dark baseline screenshots for every page (`screenshots/responsive`, `screenshots/responsive-dark`, 84 PNGs each)
- [x] Run all gates and record the results: `pnpm typecheck`, `pnpm lint` (11 warnings), `pnpm design:audit`, `pnpm boundaries`, `pnpm build`, `pnpm test`, `pnpm test:e2e:mock` (13 passed)
- [x] Record current axe and keyboard results from `pnpm test:e2e`: not re-run on real Postgres in this pass; mock E2E passed (13/13)

Exit: baseline saved, gates green, no behavior changes.

## Phase 1: One styling system

- [x] Finish the shadcn role aliases in `packages/ui/src/theme.css` (added `muted`, `destructive-foreground`)
- [x] Decide the `accent` naming (brand vs. subtle hover) and apply it everywhere (`accent` stays brand; shadcn `accent` name not aliased, use `accent-subtle*`)
- [x] Remove duplicate token definitions (none found in theme/tokens)
- [x] Update `tokens.css`, `/dev/ui`, and `docs/ui-guide.md` together

Exit: the token contract and `/dev/ui` agree.

## Phase 2: Primitives

- [x] Button, input, select, textarea (gallery shows disabled and invalid states)
- [x] Badge, card, avatar, skeleton, empty state
- [x] Dialog, dropdown, tooltip, command, toast
- [x] Tabs, table, toggle group (replaces `segmented`; `segmented` call sites are not migrated yet, see Phase 4)
- [x] Keep existing component APIs where possible so most call sites do not change

Exit: `/dev/ui` shows every primitive in every state.

## Phase 3: App shells

- [x] App shell (top bar, sidebar) (user menu trigger moved to the `Button` primitive; top-bar search trigger is still a raw button)
- [ ] Project shell (still uses legacy `project-nav*` and `project-star` classes in `globals.css`; removed in Phase 5)
- [ ] Space shell (still uses legacy `settings-nav*` classes in `globals.css`; removed in Phase 5)
- [x] Command palette (already built on the `Command` primitive)

Exit: screenshots match the baseline except for intended changes. Checked light desktop `/projects` after the change; no pixel diff against the baseline yet.

## Phase 4: Pages

- [x] 4a Lists and tables: projects, issue list, backlog, notifications, admin users, groups, audit
  - Done: projects (toolbar toggles, search input, table primitive), notifications (toggles, badges, buttons), issue list controls, backlog (sprint controls, buttons, badges), admin users (cards moved to the `Card` primitive), invite form, new-project dialog (moved to the `Dialog` primitive; the built-in close button replaces the custom one)
  - Groups and audit pages already had no legacy controls; checked by screenshot only
  - Still legacy in these lists (Phase 5): layout and row classes such as `issue-table-row`, `sort-button`, `issue-key-button`, `backlog-title`, `list-row`, `stack`, `chip`, `chip-action`, `type-chip`, `card-title`, and `card-copy`. Kept because E2E selectors and the grid layout depend on them
- [x] 4b Board and timeline: board, timeline (Gantt), reports, time report, releases, trash
  - Done: reports (raw velocity table to `Table`, link to `Button asChild`), time report (both raw tables to `Table`), releases (raw table to `Table`), trash (buttons, badges, notice)
  - Board done: toolbar (toggle group, selects, checkboxes, buttons), counts and warnings as `Badge`, empty-column button. Kept board layout classes for Phase 5: `board-card-main`, `board-column-add`, `drag-handle`, `board-card-menu`
  - Timeline done: zoom segmented control to `ToggleGroup`, Today and list buttons to `Button`, narrow-screen card to `Card`, blocked badge to `Badge`. Kept Gantt positioning classes for Phase 5: `gantt-bar`, `gantt-milestone`, `gantt-tw-btn`
- [x] 4c Forms and settings: 12 project settings pages, space settings, admin imports
  - Done: admin imports (run list, status badges, cards, `Button asChild` links, Confluence and Jira mapping builders)
  - Done: project settings — fields/components and versions, project members, permissions (raw table to `Table`), issue security (member chip remove to `IconButton`), workflow editor (cards, fields, checkboxes, raw matrix table to `Table`), plus `mono` to `font-[family-name:var(--font-mono)]` in automation, custom fields, webhooks, and issue types
  - Done: space settings (cards, fields, selects, textarea, buttons, badges)
  - Still legacy in these settings (Phase 5): layout and row classes such as `list-row`, `stack`, `row`, `settings-index-row`, `workflow-row`, `subtle`. Kept because the grid layout depends on them
  - Note: the workflow editor's "initial status" control stays a native radio; there is no `Radio` primitive in Phase 2's list. It is styled with the shared focus ring and accent token
- [x] 4d Issue detail, full issue page, page editor, space home, space page view
  - Done: full issue page and detail panel (summary input, status dropdown to the `DropdownMenu` primitive, watch and more actions to `IconButton`/`DropdownMenu`, notices to token utilities, description card, label/link/attachment/comment forms to primitives)
  - Done: page editor (header actions, history card, Normal/Wide `segmented` to `ToggleGroup`, comment and reply forms to `Textarea`/`Button`, rail sections, upload field to `Field`/`FieldLabel`)
  - Done: space home (tree action buttons, export link, template select, trash card, notices); space page view had no legacy controls
  - Fixed: moved `button, input, select, textarea { font: inherit }` into `@layer base`. It was unlayered, so it beat every Tailwind utility and the primitives' own sizing on form controls
  - Note: legacy `.row > .input` set `width: auto`, so primitives placed in an inline `.row` need `w-auto min-w-0`; applied in both issue views
  - Note: the Phase 0 baseline for `issue-full-page` was captured while the page was still a loading skeleton. `scripts/responsive-screenshots.ts` now waits for `.issue-props` and the panel's summary field before capturing
  - Still legacy (Phase 5): `page-tree-*`, `doc-tree*`, `list-row`, `stack`, `row`, `comment*`, `chip`, `chip-action`, `issue-key`, `card--wide`, `page-rail`, `outline-*`
- [x] 4e Dashboards, home, search, profile, auth (login, verify, two-factor), landing
  - Done: home dashboard (card shells, view-all actions, status and due badges, mono keys)
  - Done: search (query/filter fields to `Field`/`Input`/`Select`, Basic/Advanced `segmented` to `ToggleGroup`, notices, pagination buttons)
  - Done: profile (cards and copy to `Card`/`CardTitle`/`CardDescription`, locale select, notification checkboxes and selects, session actions, two-factor buttons/notices/secret display, API tokens already primitive-only)
  - Done: auth (login, verify, two-factor forms to `Field`/`Input`/`Button`, notices to token utilities). The login lockout e2e now targets `role="alert"` instead of `.notice--danger`
  - Done: landing (all CTAs to `Button asChild`, badges to `Badge`, shortcut hints to `Kbd`, demo badges and mono keys)
  - Note: mock mode redirects `/landing` to `/`, so the harness screenshot for both was the home dashboard (pre-existing). Landing was verified against the real dev server with Postgres in light and dark at both widths
  - Still legacy (Phase 5): `landing-*`, `home-*`, `card-head*`, `card-icon*`, `count-pill`, `h2`, `space-card*`, `search-result*`, `chips`, `chip`, `dot`, `otp`/`otp-input` (no primitive), `field`, `label`, `nav-icon`

Each group is a separate commit with its own screenshot diff and E2E run.

## Phase 5: Remove legacy CSS

- [x] Delete unused classes from `globals.css` as each screen moves over
  - Done: `scripts/legacy-classes.mjs` (`pnpm design:legacy`) reports every class as referenced or not, treating dynamic `` `prefix--${...}` `` patterns and E2E selectors as referenced; `--prune` removes rules whose classes are all dead
  - Pruned 321 lines (41 classes) in this pass; 12 more names remain only inside selectors shared with live classes
- [x] Add a script that reports legacy classes still referenced
- [ ] Target: under 1,000 lines in `globals.css`
  - Current: 1,912 lines, 200 classes (down from 5,977 / 562)
  - Utilities conversion done: shared `row`/`stack`/`subtle`/`mono`/`row-check`, the issue table, the board, the twelve-column `.grid` and `.card` shells, `btn` (22 sites), `input`/`select`/`textarea` (29 sites), `notice` (4), `list-row` (21; the class stays as an E2E hook), and `field`/`label` (66 sites), plus `chip`, `chip-action`, `card-title`, `card-copy`, `h1`, `h2` and `badge` (67 sites), `nav-icon` (157 sites; landing icon accents retargeted to scoped `svg` selectors), and the list/projects control bars (`toolbar*`, `table-toolbar`, `sort-button`, `advanced-filter`, `filter-bar`, `bulk-bar`, `saved-filters`, `list-quick-filters`, `empty*`, `search-field`, `filter-input`, `table-wrap`), the settings shell (`settings-layout`, `settings-nav*`, `settings-content`, `settings-index-*`) the project shell (`project-layout`, `project-nav*`, `project-star*`, `project-mark*`, `project-main`, `project-key`), and the app shell/sidebar (`shell-nav`, `sidebar-project*`, `brand-mark`, `topbar-search`, `workspace`). `scripts/convert-legacy-classes.mjs` codemods `className` literals with `--map`
  - Colocated per route/component: `landing/landing.css`, `timeline/timeline.css`, `backlog/backlog.css`, `(app)/home.css`, `search/search.css`
  - Existing E2E selectors that depended on removed classes now use `data-testid` (`issue-row`, `issue-table-head`, `board-card`, `board-column`, `board-swimlane-head`, `backlog-row`, `backlog-section-foot`, `backlog-sprint-form`, `#totp-secret`)
  - Not met yet. What remains is feature CSS (shells, issue page, page editor, rich editor, settings, auth) plus the shared primitives still defined as classes (`btn`, `input`, `badge`, `table`, `field`, `label`)
  - Note: backlog was converted to utilities twice and reverted both times - its seven-column row with overlapping `max-width: 900px` / `720px` blocks does not translate to arbitrary-value utilities reliably (it compiled to 3 columns instead of 2). It is colocated as CSS instead

  Remaining `globals.css` buckets (2,681 lines):

  | Bucket                  | Lines | Classes | Contents                                                                                                                                                                                        |
  | ----------------------- | ----- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Shells                  | ~446  | 44      | `shell-nav`, `topbar`, `brand`, `nav-*`, `project-nav*`, `project-star`, `project-mark`, `settings-nav*`, `settings-grid`                                                                       |
  | Issue page + comments   | ~398  | 51      | `issue-*`, `comment`, `menu`, `page-*`, `summary-*`, `dot`, `overdue`                                                                                                                           |
  | Shared primitives/forms | ~483  | 45      | `btn`, `input`, `badge`, `table`, `field`, `label`, `chip`, `empty`, `card-title/copy`, `h1/h2`, `list-row`, `toolbar`                                                                          |
  | Editor + doc tree       | ~189  | 18      | `rich-editor`, `page-tree`, `doc-tree`, `page-body`, `doc-meta`, `outline`, `rail-*`                                                                                                            |
  | Settings pages          | ~102  | 12      | residual settings-only rules                                                                                                                                                                    |
  | Auth/onboarding         | ~79   | 7       | `otp*`, `auth*`                                                                                                                                                                                 |
  | Everything else         | ~821  | 107     | `advanced-filter`, `home-item`, `sidebar-project`, `file-input`, `notice`, `tab`, `attachment-*`, `loading-*`, `bulk-bar`, `sort-button`, `filter-*`, `flow-chart*`, `side-panel`, `stat-card*` |
  | Dead rules              | ~43   | 6       | prunable now                                                                                                                                                                                    |

  To reach `<1,000` about 1,840 lines still have to go. Colocating shells, issue, editor, settings and auth with their routes/components removes ~1,214 lines (leaving ~1,620); the shared primitives bucket then has to be converted or deleted to cross the line.

## Phase 6: Code structure

- [ ] Replace the 8 raw `<table>` usages with the table component
- [ ] Move the most common inline styles (about 177) into tokens or classes
- [ ] Split the largest components (issue list, board, timeline, page editor) into smaller parts
- [ ] Behavior stays the same

## Phase 7: Verification and release

- [ ] axe checks on every page group
- [ ] Keyboard-only walkthroughs for shells, lists, boards, and forms
- [ ] Japanese text checks: long names, wrapping, no clipping
- [ ] Light and dark screenshots reviewed
- [ ] Update `docs/ui-guide.md`, `docs/features.md`, and this file
- [ ] Merge to `develop`, then release

## Done

- [x] Corporate pass (tokens, shells, admin, settings, core pages): released in v0.4.0 to v0.4.1
- [x] shadcn setup and projects table pilot on `feat/shadcn-ui`

The previous checklist is in git history (`git show 822d298:TODO.md`).
