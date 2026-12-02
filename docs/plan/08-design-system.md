# Project Plan — Part IV: Design System (section 8)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md).*

**Status: v1.0-final, frozen for Sprint 1.** This section is the design contract. The implementation source of truth is [`docs/design/tokens.css`](../design/tokens.css) (it becomes `packages/ui/src/tokens.css`). Any change goes through a PR that edits both the tokens file and the `/dev/ui` gallery; an ADR is not required for visual polish, but it is required for a new color role, a new component that changes a core flow, or a change to these principles. Page-level wireframes live in [08a-ui-layouts.md](08a-ui-layouts.md); a browsable mockup lives in [`docs/design/mockups.html`](../design/mockups.html).

## 8.1 Intent

Calm, document-first, Notion-like. The interface recedes; content and status are the loudest things on screen. One accent (green/teal), no gradients, no decorative motion, restrained shadows. Dense enough for a 10–50 person team to triage 100 issues without scrolling, readable enough for long Japanese documents.

1. **Tokens only.** No raw color, spacing, radius, shadow, or type value in a component. Every value comes from a CSS variable in `tokens.css`.
2. **One component per concept.** shadcn/ui (Radix) primitives are re-exported from `packages/ui` with app variants. Feature code never styles a raw `<button>` or `<input>`.
3. **Semantic names over palette names.** Use `--fg-muted`, not `--gray-700`; use `--status-done`, not `--success`.
4. **Dark mode is a peer.** Every token has a dark override. `System` follows `prefers-color-scheme` and is applied before hydration.
5. **Japanese is a first-class layout case.** Every component and page is reviewed with Japanese text; Enter during IME composition never submits (Part II §6.7).
6. **Calm by default, loud only for state.** Accent is for the primary action and selection; danger is for destructive and overdue; status colors appear as dots, not floods of color.

## 8.2 Design tokens

All tokens are defined in [`docs/design/tokens.css`](../design/tokens.css). The tables below are the contract; the CSS file is the implementation.

### 8.2.1 Color — neutral ramp

| Token | Light | Dark | Use |
|---|---|---|---|
| `--gray-0` | `#ffffff` | `#0b100f` | Pure surface / deep canvas |
| `--gray-50` | `#fbfcfc` | `#0e1514` | App canvas |
| `--gray-100` | `#f4f7f6` | `#141d1b` | Subtle surface, hover rows |
| `--gray-200` | `#eaf0ee` | `#1c2724` | Muted surface, code blocks |
| `--gray-300` | `#dfe7e4` | `#24312e` | Borders (light), muted (dark) |
| `--gray-400` | `#c4d2cd` | `#2b3935` | Strong borders, disabled text |
| `--gray-500` | `#a3b3ae` | `#3d4f4a` | Dividers, disabled surfaces |
| `--gray-600` | `#5d6f6a` | `#8c9c97` | Subtle text (≥ 4.5:1) |
| `--gray-700` | `#556762` | `#a3b3ae` | Muted text (≥ 4.5:1) |
| `--gray-800` | `#384845` | `#b9c7c3` | Strong muted text |
| `--gray-900` | `#1d2b28` | `#e8efec` | Primary text |

### 8.2.2 Color — accent ramp

| Token | Light | Dark |
|---|---|---|
| `--accent-50` | `#effaf7` | `#0a2421` |
| `--accent-100` | `#d7f0e9` | `#0e332e` |
| `--accent-200` | `#afe0d5` | `#12473f` |
| `--accent-300` | `#79c9ba` | `#176055` |
| `--accent-400` | `#45ad9c` | `#1e8072` |
| `--accent-500` | `#279382` | `#2fb3a2` |
| `--accent-600` | `#0f766e` | `#45c4b1` ← brand default |
| `--accent-700` | `#0b5f59` | `#74d8c9` |
| `--accent-800` | `#084b47` | `#a5e8de` |
| `--accent-900` | `#063a37` | `#d4f5ef` |

Aliases: `--accent` = 600, `--accent-hover` = 700, `--accent-active` = 800, `--accent-subtle` = 50 (light) / 100 (dark), `--accent-fg` = white on light, `#06201c` on dark (contrast, not aesthetics).

### 8.2.3 Semantic colors

| Role | Light | Dark | Use |
|---|---|---|---|
| `--bg-canvas` | `--gray-50` | `--gray-50` | App background |
| `--bg-surface` | `--gray-0` | `--gray-100` | Cards, panels, dialogs, document |
| `--bg-subtle` | `--gray-100` | `--gray-200` | Hover, secondary panels |
| `--bg-muted` | `--gray-200` | `--gray-300` | Selected rows, skeletons |
| `--fg-default` | `--gray-900` | `--gray-900` | Primary text |
| `--fg-muted` | `--gray-700` | `--gray-700` | Secondary text, labels (≥ 4.5:1) |
| `--fg-subtle` | `--gray-600` | `--gray-600` | Metadata, placeholders (≥ 4.5:1 on surface, subtle, and muted backgrounds) |
| `--border-subtle` | `--gray-200` | `--gray-300` | Internal dividers |
| `--border-default` | `--gray-300` | `--gray-400` | Input and card borders |
| `--border-strong` | `--gray-400` | `--gray-500` | Hover/focus borders |
| `--success` / `--success-subtle` | `#15803d` / `#e9f7ee` | `#4ade80` / `#10301d` | Done, saved |
| `--fg-on-success` | `#ffffff` | `#06201c` | Text on a success fill (9.8:1 dark, 5.0:1 light) |
| `--warning` / `--warning-subtle` | `#b45309` / `#fdf3e4` | `#fbbf24` / `#32240a` | Due soon, unmet rule |
| `--danger` / `--danger-subtle` | `#b42318` / `#fdecea` | `#f87171` / `#351312` | Destructive, overdue, conflict |
| `--fg-on-danger` | `#ffffff` | `#2b0a09` | Text on a danger fill (6.6:1 dark, 6.6:1 light) |
| `--info` / `--info-subtle` | `#1d4ed8` / `#eaf0fe` | `#7aa2f7` / `#131f3a` | Informational callout |
| `--status-todo` | `#64748b` | `#94a3b8` | Workflow to-do category |
| `--status-in-progress` | `#2563eb` | `#60a5fa` | Workflow in-progress |
| `--status-done` | `#16a34a` | `#4ade80` | Workflow done |
| `--focus-ring` | accent-500 @ 55% | accent-500 @ 70% | 2 px ring, 2 px offset |
| `--overlay` | `rgb(15 23 22 / .45)` | `rgb(0 0 0 / .65)` | Dialog scrim |

Never signal meaning by color alone: pair status with a text label or an icon.

### 8.2.4 Spacing, radius, elevation, z-index

- **Spacing (2 px base):** `--space-1` 2, `--space-2` 4, `--space-3` 6, `--space-4` 8, `--space-5` 12, `--space-6` 16, `--space-7` 24, `--space-8` 32, `--space-9` 48, `--space-10` 64, `--space-11` 96.
- **Radius:** `sm` 4 for inputs/badges, `md` 6 for buttons/rows, `lg` 8 for cards/panels, `xl` 12 for dialogs/sheets, `2xl` 16 for large surfaces, `full` for pills/avatars.
- **Elevation:** `--shadow-sm` resting cards, `--shadow-md` dropdown/popover, `--shadow-lg` dialog/sheet. No shadow on the app shell or page document.
- **Z-index:** sticky 10, dropdown 100, overlay 200, modal 300, toast 400. Never invent local values.

### 8.2.5 Fixed dimensions

`--topbar-h` 48, `--sidebar-w` 240, `--sidebar-collapsed-w` 56, `--row-height` 36 (compact 28), `--control-sm/md/lg` 28/32/40, `--panel-w` 480, `--tree-w` 280, `--rail-w` 280, `--reading-w` 720, `--reading-wide-w` 1040, `--content-max-w` 1600, `--form-max-w` 880, `--dialog-w` 560, `--palette-w` 640.

### 8.2.6 Motion

`--motion-fast` 120 ms (hover, focus), `--motion-base` 180 ms (menus, panels), `--motion-slow` 260 ms (dialogs, page transitions), `--ease` `cubic-bezier(.2,0,.2,1)`. Under `prefers-reduced-motion: reduce`, all three become `0ms`; the "live" SSE pulse is removed.

## 8.3 Typography

**Fonts** (self-hosted, no CDN):

- Sans: `"Inter Variable", -apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Yu Gothic", "Meiryo", "Noto Sans JP", sans-serif`.
- Mono: `ui-monospace, "SFMono-Regular", "JetBrains Mono", Consolas, monospace`.

Inter has no Japanese glyphs; the Japanese system face is picked per glyph. Never set a Japanese font first for Latin UI.

| Token | Size | Line height | Weight | Use |
|---|---|---|---|---|
| `--text-3xl` / display | 36 px | 1.2 | 700 | Marketing/login only |
| `--text-2xl` / h1 | 30 px | 1.25 | 600 | Page/document title |
| `--text-xl` / h2 | 24 px | 1.3 | 600 | Section title |
| `--text-lg` / h3 | 18 px | 1.4 | 600 | Card/group title |
| `--text-md` / body-lg | 16 px | 1.6 | 400 | Document body, long text |
| `--text-base` | 14 px | 1.5 | 400/500 | Default UI text |
| `--text-sm` | 13 px | 1.5 | 400/500 | Table cells, secondary |
| `--text-xs` | 12 px | 1.4 | 500 | Metadata, chips, kbd |

Rules: document body uses 16 px / 1.75 (Japanese needs more leading); headings use 1.25 and `letter-spacing: -0.01em` (never on Japanese); `font-feature-settings: "palt" 1` on Japanese headings only; issue keys and code use mono; no justified text; max reading width 720 px (Normal) / 1040 px (Wide).

## 8.4 Layout and grid

- **Grid:** 12 columns, 24 px gutter, 24 px page padding (16 px under 768 px), content max 1600 px. Settings/admin use a centered 880 px column.
- **App shell:** top bar 48 px full width; sidebar 240 px (collapsed 56 px); main content scrolls independently.
- **Breakpoints:** `sm` 640, `md` 768 (sidebar → drawer), `lg` 1024 (full app), `xl` 1280 (rails visible). Reading, commenting, and triage usable at 360 px; Gantt is desktop-only and shows a notice below 1024 px.
- **Panels:** issue detail side panel 480 px; on `< 1024 px` it becomes a full-screen sheet with a back button.
- **Document layout:** page tree 280 px + reading column (720/1040) + right rail 280 px (collapsible). Under 1280 px the rail moves below the document; under 768 px the tree becomes a drawer.
- **Density:** `comfortable` (row 36 px, control 32 px) and `compact` (row 28 px, control 28 px) come from `data-density` and only affect spacing/row heights.

## 8.5 Components

Every component lives in `packages/ui`, is documented in `/dev/ui`, and shows these states: default, hover, focus-visible, active, disabled, loading, error (where applicable), plus a Japanese sample.

### 8.5.1 Core components

| Component | Spec | States / notes |
|---|---|---|
| **Button** | Height 28/32/40 (sm/md/lg), padding 8/12/16, radius `md`, gap 6, icon 16. Variants: primary (accent fill), secondary (surface + border), ghost (transparent), danger. | hover surface shift, focus ring, active 1 px inset, disabled 45% opacity + `not-allowed`, loading spinner replaces icon and keeps width. |
| **Icon button** | Square 28/32/40. Requires `aria-label` and tooltip. | Same as button; used in toolbars and card menus. |
| **Input / Textarea** | Height 32 (sm 28), padding 8×10, radius `md`, border `--border-default`. Textarea min 3 rows, auto-grow. | focus ring + border accent; error border `--danger` + `aria-describedby`; disabled surface muted; placeholder `--fg-subtle`. |
| **Select / Combobox** | Same box as input; chevron 16 right; menu `--shadow-md`, max height 320, keyboard type-ahead. | listbox roles, `aria-expanded`, empty result row, disabled options. |
| **Checkbox / Radio / Switch** | 16 px box/radio, 32×18 switch. Label always clickable; hit area ≥ 32 px. | indeterminate checkbox for group select; switch used for settings only. |
| **Dialog / Sheet** | Dialog max 560 px, radius `xl`, padding 24; Sheet from right 480/560. Overlay `--overlay`. | focus trap, Esc closes, return focus to trigger, scroll lock; destructive uses AlertDialog with a verb. |
| **Dropdown / Popover** | Radius `lg`, `--shadow-md`, padding 4, item height 32. | arrow keys, Home/End, `aria-haspopup`, no hover-only actions. |
| **Tabs** | Underline or pill; height 36; active accent text + 2 px indicator. | roving tabindex, panel labelled by tab. |
| **Badge / Chip** | Height 20/24, radius `full`, 12 px medium. Chip removable with labelled ×. | label chips max 2 on a board card, then `+N`. |
| **Avatar** | 20/24/28/32; radius `full`; initials fallback; placeholder user gets a dashed ring. | group stacks overlap 4 px; `aria-label` with the person's name. |
| **Tooltip** | 400 ms delay, 8 px offset, max 240 px, `--bg-inverse` text `--fg-inverse`. | also on focus; never the only place for critical info. |
| **Toast** | Bottom-right, 360 px, radius `lg`, `--shadow-lg`, auto-dismiss 5 s (errors persist), one action (Undo/Retry). | `role="status"`, pause on hover/focus. |
| **Skeleton** | Matches final row/line height; shimmer disabled under reduced motion. | no layout shift when data arrives. |
| **Empty / Error state** | Icon 24, one sentence, one primary action; error adds a secondary "Copy details". | empty is not an error; never blame the user. |
| **Table / Virtual list** | Sticky header 36; row 36/28; checkbox column 40; hover `--bg-subtle`; selection `--bg-muted`. | sortable headers announce direction; inline edit affordance on hover/focus. |
| **Breadcrumb / Tree row** | Tree indent 16/level; disclosure 16; drag handle on hover and keyboard focus. | `aria-expanded`, `aria-level`, arrow-key tree navigation. |
| **Kbd** | Border `--border-default`, radius `sm`, mono 12, padding 2×5. | used for shortcuts (`c`, `⌘K`, `Esc`). |
| **Banner** | Full-width within content, 40 px, subtle semantic background. | instance-admin banner; page conflict banner with actions. |
| **Progress / Chart** | Bar 4/8 px, accent; chart series use status/semantic colors. | always include a text value; charts have an accessible table fallback. |

### 8.5.2 Editor chrome (shared with Part II §6.7)

Toolbar 40 px with icon buttons; slash menu 280 px; bubble menu floating; block handle on hover/focus; comment editor uses the same component with a reduced node set. All menus must check `event.isComposing || event.keyCode === 229` before acting on Enter.

### 8.5.3 Data-display composites

- **Filter bar:** input + chips in one row; chips are removable; raw text and chips stay in sync; autocomplete groups by field; invalid input highlights the range and never executes partially.
- **Bulk action bar:** appears above the table when ≥ 1 row is selected; shows count, primary actions, clear; sticky while scrolling.
- **Issue card (board):** type icon, key (mono), title (2 lines clamp), priority icon, avatar, estimate, due (danger if overdue), max 2 labels + count, blocked indicator.
- **Sprint header (backlog):** name, dates, goal, issue count, estimate sum, menu (edit/start/complete/delete).
- **Gantt bar:** accent fill for normal, `--warning` for at-risk, `--danger` border for a blocked dependency; milestone as a diamond.

## 8.6 Patterns

- **Loading:** skeleton for > 150 ms; never a full-page spinner in a panel; optimistic updates with rollback + toast on failure.
- **Empty:** icon + one sentence + one action ("Create your first issue"); distinguish "no data" from "no results for this filter" (offer Clear filters).
- **Errors:** inline field errors, toast for transient failures, banner for persistent/conflict states; always keep the user's draft.
- **Unsaved changes:** autosave with "Saving… / Saved / Offline, retrying"; warn only when navigation would lose an uncommitted change that cannot be recovered.
- **Destructive actions:** AlertDialog naming the object and the consequence; soft delete with Undo toast where the domain supports it.
- **Concurrency:** `CONFLICT` shows a banner with Review/Overwrite; never silently merge (Part II §6.4, §6.8).
- **Permissions:** a hidden resource returns Not Found, not an error page that reveals it exists. The instance-admin banner is the only exception.
- **Long content:** clamp to 2 lines in cards; full text on the detail page; no horizontal scroll in prose; tables scroll horizontally with a sticky key column.

## 8.7 Iconography

- **Set:** lucide-react only (MIT), 16 px inline with 14 px text, 20 px in toolbars, 24 px in empty states. Stroke 1.75, `currentColor`.
- **Pairs with labels:** icon-only buttons require `aria-label`; a nav icon always has a visible label except in the collapsed sidebar (tooltip then).
- **Status icons:** circle for to-do, half-circle for in-progress, check for done; never rely on fill color alone.
- **No emoji as UI icons.** Emoji may appear in user content only.

## 8.8 Content and localization

- **Voice:** short, calm, specific. "Could not save the page. Your text is safe — retry." not "Oops! Something went wrong."
- **Errors name the object and the next action.** Permission errors never reveal hidden resource names.
- **Sentence case** for labels and buttons ("New issue", not "New Issue").
- **Dates:** relative for recent ("2 min ago"), absolute in tooltips; `date` values render in the user's timezone only where a time exists. Due dates are day-level and never shift by timezone.
- **Numbers/plurals:** ICU messages via next-intl; Japanese has no plural form, so never concatenate "1 issue(s)".
- **Japanese:** UI and emails ship in `ja` at parity in v1; line breaks are natural (no fixed-width Latin assumptions); full-width/half-width input is normalized for search (ADR-002) but preserved in content.
- **English source:** `en` is the source catalog; every new string lands in both catalogs in the same PR (`i18n-check` skill).

## 8.9 Accessibility

- WCAG 2.2 AA for all core flows. Contrast ≥ 4.5:1 text, ≥ 3:1 large text and UI boundaries.
- Keyboard: every action reachable, including board/backlog/page-tree drag and drop (lift with Space, move with arrows, drop with Space, cancel with Esc) with screen-reader announcements.
- Focus: always visible (`--focus-ring`, 2 px + 2 px offset); never removed; dialogs restore focus.
- Forms: labels are real `<label>`s, errors linked with `aria-describedby`, required state announced.
- Motion: honor reduced motion; no autoplay; no flashing.
- Zoom: usable at 200% and 320 px CSS width.
- Tests: `@axe-core/playwright` zero violations on the gallery and key pages; keyboard-only Playwright flows.

## 8.10 Implementation and theming

```
packages/ui/
├─ src/tokens.css        # copied from docs/design/tokens.css
├─ src/components/       # themed shadcn/Radix primitives + app variants
├─ src/layouts/          # AppShell, SettingsLayout, DocumentLayout
└─ src/gallery/          # /dev/ui: every component × state × theme × density
apps/web/src/app/dev/ui/  # gallery route (development builds only)
```

- Tailwind v4 `@theme` maps to these variables; components use utility classes that reference them. A CI grep fails on hex/rgb literals outside `tokens.css`.
- Theme is stored in `users.prefs` (`system | light | dark`) and applied with `data-theme` on `<html>` before hydration (inline script, no flash). Density uses `data-density`.
- The gallery is the visual-test target: Playwright screenshots in light, dark, compact, and a Japanese sample.
- Icons are imported per-icon (tree-shaken); no icon font.

## 8.11 Acceptance criteria

- [ ] No component contains a literal color/spacing/shadow value; CI grep fails on hex codes outside `tokens.css`.
- [ ] Every gallery entry renders in light + dark and comfortable + compact, with English and Japanese samples.
- [ ] axe reports zero violations on the gallery and on login, list, board, page view, and issue detail in both themes.
- [ ] Keyboard-only traversal reaches every interactive element; focus is always visible; drag and drop is operable by keyboard.
- [ ] Playwright screenshots of the gallery are stable across runs (deterministic fonts and motion).
- [ ] All text token pairs pass contrast in both themes; the dark primary button uses `--fg-on-accent` (dark text), and danger/success fills use `--fg-on-danger` / `--fg-on-success`, all measured.
- [ ] Theme and density changes persist across reload with no flash of the wrong theme.
- [ ] `tokens.css` and this section agree; a change to either updates the other in the same PR.
- [ ] Every main page matches the wireframe and responsive rules in [08a-ui-layouts.md](08a-ui-layouts.md).
