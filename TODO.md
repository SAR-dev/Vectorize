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
- Every page change includes a before/after screenshot comparison (1440 and 390 px).
- Rollback is a revert of that phase's commits.
- Gates: `pnpm typecheck`, `pnpm lint`, `pnpm design:audit`, `pnpm boundaries`, `pnpm build`,
  `pnpm test`, `pnpm test:e2e:mock`.

## Phase 0: Baseline and safety net

- [x] Create `refactor/full` from `develop`
- [x] Capture light and dark baseline screenshots for every page (`screenshots/responsive`, `screenshots/responsive-dark`, 84 PNGs each)
- [x] Run all gates and record the results: `pnpm typecheck`, `pnpm lint` (11 warnings), `pnpm design:audit`, `pnpm boundaries`, `pnpm build`, `pnpm test`, `pnpm test:e2e:mock` (13 passed)
- [x] Record current axe and keyboard results from `pnpm test:e2e`: not re-run on real Postgres in this pass; mock E2E passed (13/13)

Exit: baseline saved, gates green, no behavior changes.

## Direction change: Paper look, tight density, light only

- [x] Tokens v1.4: neutral grays, one blue accent (`#1d4ed8`), flat surfaces, tighter rows and controls (row 28px, control 24/28/36px, top bar 44px, sidebar 216px)
- [x] Dark theme removed completely: token block, `ThemeProvider`, `ThemeToggle`, `public/theme.js`, command-palette theme items, translations, dark audit pass, `screenshots:dark`, and the dark axe E2E step. The offline page and manifest/viewport `theme_color` follow the new accent
- [ ] Review the whole app at the new density (touch targets in rows and icon buttons are now 24px; check dense tables, board cards and the page editor)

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

- [x] App shell (top bar, sidebar) (user menu trigger and the top-bar search trigger are on the `Button` primitive)
- [x] Project shell (layout, nav and star moved to utilities and primitives; the star is an `IconButton`)
- [x] Space shell (layout and nav moved to utilities)
- [x] Command palette (already built on the `Command` primitive)
- [x] Project and sidebar monograms use utilities (`PROJECT_MARK_CLASSES` in `lib/project-mark.ts`); this also fixes the Projects table, where a missing space meant the colored mark never applied

Exit: screenshots match the baseline except for intended changes. **Still open:** the code is done, but
no before/after screenshot comparison or E2E was run for the shells (no browser in the environment
that made these changes). Intended visual differences to look for: search trigger and star now use the
shared button focus ring; monogram tints mix in `oklab` instead of `srgb`; the Projects table now shows
the colored monogram.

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
- [x] Target: under 1,000 lines in `globals.css`
  - Result: 242 lines, 28 classes (down from 5,977 / 562). The earlier 2,681-line bucket table was stale; the file was 1,913 lines when this pass started
  - Dead rules removed (including `.kbd`, `.menu`, `.tab`, `.tabs`, `.app`, which `design:legacy` cannot see because it counts any matching string as a reference)
  - Feature styles are colocated with the route or component that uses them (23 stylesheets): `components/{otp-input,loading-overlay,modal,comment,rich-editor,attachment-view}.css`, `(app)/{space-card,home}.css`, `login/auth.css`, `s/[key]/space.css`, `s/[key]/[pageId]/page-editor.css`, `p/[key]/{summary,reports,timeline}.css`, `p/[key]/board/board.css`, `p/[key]/list/side-panel.css`, `p/[key]/settings/workflow/workflow.css`, `browse/[issueKey]/issue-page.css`, `notifications/notifications.css`, `projects/projects.css`, `dev/ui/gallery.css`, plus additions to `search.css` and `landing.css`
  - What stays global: font faces, reset, nprogress, `.page`, `.page-head`, `.sub`, `.dot*`, `.list`, `.chips`, `.type-chip`, `.field-error`, `.visually-hidden`, `.issue-head`, `.issue-type*`, `.status-dot*`, `.priority-mark*`, and the print rules for the shell
  - Verification done: production-build CSS was diffed rule by rule against the pre-move build. Every moved rule is present and unchanged; the only differences are selector lists split per file (`@media print`, `.detail-grid, .workflow-row`). Every file that uses a moved class loads its stylesheet (import graph check)
  - **Still open:** the rule-set diff proves the rules moved intact, not that cascade order is unchanged on screen. Screenshots (1440 and 390 px) and `pnpm test:e2e` still need a run
  - Note: `@media print` no longer hides buttons or notices. It targeted `.btn` and `.notice`, which no longer exist, so printed pages show `Button` controls. Use `print:hidden` on the controls that should not print

## Phase 6: Code structure

- [x] Replace the 8 raw `<table>` usages with the table component
- [x] Move the most common inline styles (about 177) into tokens or classes
- [x] Split the largest components (issue list, board, timeline, page editor) into smaller parts
- [x] Behavior stays the same

## Phase 7: Verification and release

- [ ] axe checks on every page group
- [ ] Keyboard-only walkthroughs for shells, lists, boards, and forms
- [ ] Japanese text checks: long names, wrapping, no clipping
- [ ] Screenshots reviewed
- [ ] Update `docs/ui-guide.md`, `docs/features.md`, and this file
- [ ] Merge to `develop`, then release

## Done

- [x] Corporate pass (tokens, shells, admin, settings, core pages): released in v0.4.0 to v0.4.1
- [x] shadcn setup and projects table pilot on `feat/shadcn-ui`

The previous checklist is in git history (`git show 822d298:TODO.md`).
