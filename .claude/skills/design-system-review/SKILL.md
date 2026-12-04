---

name: design-system-review
description: Review a UI change against the Vectorize token, layout, contrast, keyboard, and Japanese-text contracts before calling it done.
---

# Design-system review

Use this skill after any UI change and before a sprint demo. For implementation work, pair it
with the `ui-polish` skill and run `pnpm design:audit` first (token contrast in light/dark plus a
raw-color scan).

1. Read `docs/plan/08-design-system.md` and the relevant layout in
   `docs/plan/08a-ui-layouts.md`.
2. Check that every color, spacing, radius, shadow, and z-index comes from
   `packages/ui/src/tokens.css`. Flag raw hex values, arbitrary pixel
   spacing, and invented z-index values.
3. Check light and dark mode. Text and icons must meet WCAG AA contrast; status colors must remain
   distinguishable without color alone.
4. Check all component states: default, hover, focus-visible, active, disabled, loading, empty,
   error, and permission-denied.
5. Check keyboard flow: Tab order, Escape to close overlays, Enter/Space activation, visible focus,
   and no keyboard trap. Motion must respect reduced motion.
6. Check English and Japanese at the same time. Japanese must not clip, wrap awkwardly, or change
   control heights; use the UI font stack and document-width rules.
7. Check responsive layouts at the breakpoints in the layout contract; tables may hide secondary
   columns but must keep key, title, status, and the primary action reachable.
8. Check that auth pages load no third-party assets and keep `Referrer-Policy: no-referrer`.
9. Record findings in the sprint retro; fix blockers before merge.
