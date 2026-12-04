---
name: design-system-review
description: Use when reviewing a Vectorize UI change for tokens, contrast, states, keyboard access, responsive behavior, and Japanese text.
---

# Design-system review

Review against `docs/plan/08-design-system.md`, `docs/plan/08a-ui-layouts.md`, `docs/ui-guide.md`,
and the canonical tokens in `packages/ui/src/tokens.css`.

For implementation work, pair this with the `ui-polish` skill. Run `pnpm design:audit` first: it
checks light/dark token contrast and fails on raw colors outside the token/style layer.

- No raw colors, spacing, radii, shadows, or z-index values; use tokens.
- Verify light and dark contrast (WCAG AA) and that status is not conveyed by color alone.
- Cover default, hover, focus-visible, disabled, loading, empty, error, and permission states.
- Check Tab order, Escape/Enter/Space behavior, focus visibility, and reduced motion.
- Check English and Japanese together for clipping, wrapping, and control-height changes.
- Check responsive breakpoints; keep key, title, status, and the primary action reachable.
- Auth pages: no third-party assets, `Referrer-Policy: no-referrer`.
- Write findings into the sprint retro and fix blockers before merge.
