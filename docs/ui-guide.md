# UI guide — how the interface behaves

A working reference for building and modifying the Vectorize UI. The formal design
**contract** lives in [`packages/ui/src/tokens.css`](../packages/ui/src/tokens.css) and the `/dev/ui`
gallery (tokens, components, acceptance criteria); this guide is the day-to-day *behavior* layer:
the rules you apply when you touch a screen, and the shared visual language that keeps every page
reading as one product.

Read it top-to-bottom once; after that, use the [Checklist](#checklist) before reporting a UI change
done and the [Do / Don't](#do--dont) section when in doubt.

## The one-paragraph intent

Calm, document-first, Notion-like. The chrome recedes; **content and status are the loudest things on
screen**. One accent (blue, `#1d4ed8`), no gradients, no decorative motion, restrained shadows. Dense
enough to triage 100 issues without scrolling, readable enough for long Japanese documents. Status is
signaled with a small colored dot and a text label — never a flood of color.

## 1. Tokens are the only source of truth

- Every color, spacing, radius, shadow, font size, and z-index comes from a CSS variable in
  [`packages/ui/src/tokens.css`](../packages/ui/src/tokens.css). **No raw values in a component.**
  A CI grep fails on hex/rgb literals outside `tokens.css`.
- Use **semantic** names (`--fg-muted`, `--bg-subtle`, `--status-done`), not palette names
  (`--gray-700`, `--success`). If a semantic role doesn't exist, that's a signal you need a token, not
  a one-off value.
- Spacing is a 2 px base scale (`--space-1` … `--space-11`). Pick the nearest step; don't invent
  `14px`.
- Z-index is a closed set: sticky 10, dropdown 100, overlay 200, modal 300, toast 400.
- To change a token, edit `tokens.css` **and** the [`/dev/ui`](https://github.com/SAR-dev/Vectorize/tree/develop/apps/web/src/app/%28app%29/dev/ui)
  gallery in the same PR, and document the change in this guide.

### Styling layers

Use them in this order:

1. `packages/ui` primitives (`Button`, `Input`, `Card`, `Badge`, `Table`, …) for controls and surfaces.
2. Tailwind utilities that read tokens (`gap-[var(--space-4)]`, `text-fg-muted`) for layout.
3. A colocated stylesheet (`import "./thing.css"` in the route or component that owns it) only when a
   utility cannot express the rule: grid templates with several breakpoints, descendant selectors
   into rich content, keyframes, or `@media print`.

`apps/web/src/app/globals.css` is small on purpose. It holds the font faces, the document reset,
the nprogress bar and a handful of classes shared across unrelated routes (`.page`, `.page-head`,
`.list`, `.chips`, `.issue-type*`, `.status-dot*`, `.priority-mark*`, `.visually-hidden`). Do not add
feature styles to it; put them next to the code that uses them. `pnpm design:legacy` reports classes
in `globals.css` that nothing references, and `--prune` removes them.

A colocated stylesheet is global once it loads, and unlayered rules beat Tailwind utilities. Keep the
classes of one stylesheet on an element together with, at most, classes from another file that set
different properties, because load order between stylesheets is not guaranteed. Keep selectors at
single- or two-class specificity; the Biome `noDescendingSpecificity` rule rejects a raw-element
selector that follows a higher-specificity one. Prefer a dedicated class (`.gantt-tw-btn`) over a
compound selector (`.gantt-tw button`) for state styling.

## 2. Layout system

- **App shell** (all authenticated pages): 48 px top bar, 240 px sidebar (56 px collapsed), main
  content scrolls independently. No page reinvents navigation — every page uses the shell and its own
  `.page-head` + `.tabs` where the page has sibling views.
- **Breakpoints:** `sm` 640 · `md` 768 (sidebar → drawer) · `lg` 1024 (full app) · `xl` 1280
  (document rail visible). Reading, commenting, and triage must work at 360 px. The Gantt is
  desktop-only and shows a notice below 1024 px.
- **Panels:** the issue detail side panel is 480 px; below 1024 px it becomes a full-screen sheet.
- **Document layout:** page tree 280 px + reading column (720 px Normal / 1040 px Wide) + right rail
  280 px (collapsible). Under 1280 px the rail moves below the document; under 768 px the tree is a
  drawer.
- **Density:** `comfortable` (row 36 px, control 32 px) and `compact` (row 28 px, control 28 px)
  come from `data-density` and only affect row/control heights.

## 3. Component states

Every interactive component carries the full state set — design and review against all of them, not
just the default:

`default · hover · focus-visible · active · disabled · loading · empty · error · permission-denied`

- **Focus is always visible** (`--focus-ring`, 2 px + 2 px offset) and is never removed.
- **Loading** uses a skeleton that matches the final row/line height (no layout shift) for anything
  over ~150 ms; never a full-page spinner inside a panel.
- **Empty** is not an error: icon + one calm sentence + one primary action. Distinguish "no data"
  ("No issues yet") from "no results for this filter" ("No issues match — Clear filters").
- **Error** names the object and the next action, and always preserves the user's draft.
- **Permission-denied** on a hidden resource returns *Not Found*, never a page that reveals the
  resource exists.

## 4. Keyboard model

- **Global:** `⌘K` / `Ctrl K` search, `Esc` closes the topmost overlay, `g`-then-key navigation
  (`g h` home, …). Keep the full map in this section.
- **Every action is reachable by keyboard**, including drag-and-drop: lift with **Space**, move with
  **arrows**, drop with **Space**, cancel with **Esc** — announced to screen readers via a live
  region.
- **IME-safe:** Enter during composition never submits. Check
  `event.nativeEvent.isComposing` (or `keyCode === 229`) before acting on Enter in every input and
  editor field.
- **Tab order** follows visual order; dialogs trap focus and return it to the trigger on close.
- **Accessible names:** every `role="dialog"` element needs a name (`aria-labelledby` pointing at
  its heading). Inline field controls must include their visible text in the accessible name
  (WCAG 2.5.3 / axe `label-content-name-mismatch`); a decorative avatar is `aria-hidden` with an
  `sr-only` label supplying the field context.
- The command palette (cmdk) keeps DOM focus on its search input and marks the active result with
  `aria-selected`; arrow keys move that selection rather than moving focus to each option.
- These shell, list, board, and form flows are verified end-to-end in `e2e/keyboard.spec.ts`.

## 5. English and Japanese are equal layout cases

- `en` is the source catalog; **every new string lands in both `en.json` and `ja.json` in the same
  PR** (`i18n-check`).
- Japanese must not clip, wrap awkwardly, or change control heights. It uses the same UI font stack
  (Inter has no JP glyphs; the system JP face is picked per glyph).
- Document body is 16 px / 1.75 for Japanese leading; headings get `letter-spacing: -0.01em` in Latin
  only, and `font-feature-settings: "palt" 1` on Japanese headings only.
- Plurals use ICU messages — Japanese has no plural form, so never concatenate `"1 issue(s)"`.
- When you touch the editor, search, email, or file names, **test with Japanese text** explicitly
  (e.g. `システム設計書の更新`).

## 6. Status, type, and people — the shared visual language

These four elements appear across list, board, backlog, timeline, home, and issue detail. Keep them
consistent everywhere:

- **Status badge** — a pill with a colored **dot** + the status name. The color comes from the
  workflow **category**, applied as `badge badge--${category}`:
  - `badge--todo` → neutral (slate)
  - `badge--in_progress` → accent blue
  - `badge--done` → green
  The class name **must** match the DB category value exactly (`in_progress`, not `in-progress`) —
  the class is generated from the data. Status is never shown by color alone; the name is always
  present.
- **Type icon** — a small lucide icon by issue type: `Bug` (danger) for bug, `Layers` (warning) for
  epic, `ListTree` for subtask, `CheckSquare` (muted) for everything else. The icon may carry a
  category color, but the type is also always available as text where space allows.
- **Avatar** — from `@app/ui` (`<Avatar name userId size>`). Initials chip over one of the five
  `--avatar-*` fills chosen by a stable per-user hash, with a contrast-checked `--avatar-fg`. The **person's name is always rendered beside
  the chip**; the chip alone is never the only identifier.
- **Priority** — shown as a compact label/badge; the highest priority is the most saturated, the
  lowest the most muted. Overdue **due dates** turn `--danger`.

## 7. Do / Don't

**Do**

- Reuse `packages/ui` primitives and token-based utilities before writing new CSS.
- Reach for a token when you reach for a literal.
- Pair every status color with text (and an icon where it helps).
- Keep one primary action per view; the accent is reserved for it and for selection.
- Write calm, specific copy in sentence case ("New issue", "Could not save — retry").
- Add an authorization test for every new tRPC procedure, and a Japanese sample to any new gallery
  entry.

- Use `--text-title` (20px) for page titles, `--radius-xl` (8px) or smaller for surfaces, and
  `--row-height` (28px) for table rows: the tight density of tokens v1.4.
- Cards are bordered, not shadowed. An empty state inside a `.card` is flattened by CSS; don't wrap
  it in a second bordered box.
- Column spans (`.card--wide` and friends) only apply inside `.grid`; elsewhere use the parent's
  own layout. The legacy `.grid` class lives in the `components` layer so Tailwind `grid-cols-*`
  utilities override it.

**Don't**

- Don't invent colors, spacing, radius, shadows, or z-index values.
- Don't signal meaning by color alone.
- Don't let a component own raw `<button>`/`<input>` styling — use the `@app/ui` variants.
- Don't add a setting without a written justification.
- Don't put server secrets in the client bundle or logs.
- Don't adopt a paid Tiptap Pro extension or an unlicensed dependency.
- Don't commit `.env`, credentials, tokens, or real customer data.
- Don't commit `graphify-out/` or `.claude/settings.json`.

## Checklist

Before reporting a UI change complete (mirrors the `design-system-review` skill):

1. Read this guide and the canonical tokens in `packages/ui/src/tokens.css`.
2. Every color/spacing/radius/shadow/z-index is a token — no raw values.
3. Text and icons meet WCAG AA contrast; status stays distinguishable without
   color alone.
4. All states present: default, hover, focus-visible, active, disabled, loading, empty, error,
   permission-denied.
5. Keyboard: Tab order, Esc closes overlays, Enter/Space activate, focus visible, no trap; motion
   respects reduced-motion. Walk the shell, list, board, and forms with the keyboard alone.
6. English **and** Japanese render correctly at the same time — no clipping, wrap, or height change.
   Long Japanese names are checked for overflow and clipping at both 1440 and 390 in
   `e2e/japanese.spec.ts`.
7. Axe reports no serious/critical violations for every affected page group, including open
   dialogs (`e2e/a11y.spec.ts`).
8. Responsive at the contract breakpoints; tables hide secondary columns but keep key, title,
   status, and the primary action reachable.
9. Auth pages load no third-party assets and keep `Referrer-Policy: no-referrer`.
10. Run the touched package's checks, then `pnpm typecheck`, `pnpm test`, `pnpm lint` (and
    `pnpm build`), then `graphify update .`. Record findings in the sprint retro; fix blockers before
    merge.
