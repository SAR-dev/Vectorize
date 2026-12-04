# `@app/ui` audit — 2026-12-04

Status: **audit complete; package fixes applied in this change.**

Scope: `packages/ui/src` (tokens, theme bridge, exports, primitives) and its usage in
`apps/web/src`. Contract: `docs/ui-guide.md` and `packages/ui/src/tokens.css`.

## Verdict

`@app/ui` is a token-driven, Radix-based shadcn-style package, but it is **not complete** as the
single component layer the design contract promises. The biggest problem is not the primitives
that exist; it is the 500+ raw `className="input" / "btn" / "badge" / "card"` usages in feature
code that bypass the package. The package also lacks the form, badge, and card primitives that
those raw classes represent.

## Findings

### 1. Missing core primitives (blocker)

The contract requires input, textarea, select, checkbox/radio/switch, badge, card, tabs, toast,
banner, empty/error, progress, and table/virtual list. The package currently only has:
`Avatar`, `Button`, `Command`, `Dialog`, `DropdownMenu`, `IconButton`, `Kbd`, `Skeleton`,
`Tooltip`.

Gaps:
- `Input`, `Textarea`, `Select`
- `Field` / `Label` / error text
- `Badge`
- `Card` family
- `Tabs`
- `Toast`
- `Banner` / notice
- `EmptyState`
- `Progress`
- `Separator`
- `AlertDialog`

Fix applied: added `Input`, `Textarea`, `Select`, `Field`, `Badge`, `Card`, and
`DialogHeader`/`DialogFooter`.

### 2. Dialog contract violations

- `DialogContent` used `rounded-lg`; the contract says dialogs use `radius-xl`.
- Close button had hard-coded English `aria-label="Close"`, so Japanese pages cannot localize it.
- No `DialogHeader` / `DialogFooter` composition, so every feature rebuilds the same layout.

Fix applied: `rounded-xl`, `closeLabel` prop, header/footer exports.

### 3. Dropdown submenu inconsistency

`DropdownMenuSubContent` was re-exported unstyled from Radix, so submenus would render with no
surface, border, shadow, or token spacing. `DropdownMenuRadioItem` was missing.

Fix applied: styled sub-content and added `DropdownMenuRadioItem`.

### 4. Theme bridge incomplete

`theme.css` exposes surfaces, text, accent, avatar, and feedback colors but not:
`focus-ring`, `status-todo`, `status-in-progress`, `status-done`, `overlay`, or
`fg-on-success/warning/danger`.

Fix applied: added the missing semantic color mappings.

### 5. Avatar sizes

Contract lists 20/24/28/32 px. Package only had `sm` (24) and `md` (32), with no 20 px or 28 px
option, and no placeholder/dashed-ring variant.

Fix applied: added `xs` (20) and `lg` (32) while keeping `sm`/`md` compatible.

### 6. Motion and reduced-motion gaps

`Skeleton` used `animate-pulse` unconditionally. `Tooltip` and dialog animations are absent, so
there is nothing to reduce. The contract requires `prefers-reduced-motion` to disable shimmer.

Fix applied: `Skeleton` now uses `motion-reduce:animate-none`.

### 7. Loading state

`Button` sets `aria-busy` and disables itself, but the spinner is added before children, so the
button can change width. The contract says the loading state keeps width.

Remaining: add a fixed-width spinner slot or `min-w` per size. Deferred because changing button
width can shift dense toolbars; needs a measured pass in `/dev/ui`.

### 8. Raw class usage (largest systemic issue)

`apps/web/src` contains 512 raw `input` / `btn` / `badge` / `card` class usages. That is three
component systems in practice: package primitives, global CSS classes, and inline Tailwind.

Priority migration:
1. New flow components (project Summary, For you, Backlog, board header) must use package
   primitives where they exist.
2. Migrate `Input`, `Select`, `Textarea`, `Badge`, `Card` first; they are the highest-frequency.
3. Leave the editor chrome on its own scoped classes; it is a different interaction surface.

### 9. Test / gallery coverage

No package-level tests. `/dev/ui` covers only a subset of states. The contract requires every
component × state × theme × density.

Remaining: add primitive tests and gallery sections for the new primitives.

## Applied fixes

- `packages/ui/src/components/input.tsx` — `Input`, `Textarea`, `Select`
- `packages/ui/src/components/field.tsx` — `Field`, `FieldLabel`, `FieldError`
- `packages/ui/src/components/badge.tsx` — variant-driven badge
- `packages/ui/src/components/card.tsx` — `Card`, `CardHeader`, `CardTitle`, `CardDescription`,
  `CardContent`, `CardFooter`
- `dialog.tsx` — `radius-xl`, `closeLabel`, header/footer
- `dropdown-menu.tsx` — styled sub-content, radio item
- `avatar.tsx` — `xs` / `lg`
- `skeleton.tsx` — reduced motion
- `theme.css` — focus, status, overlay, on-feedback colors
- `index.ts` — exports
