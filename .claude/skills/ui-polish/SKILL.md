---

name: ui-polish
description: Use when improving, beautifying, or redesigning a Vectorize screen while keeping the token contract, states, accessibility, and Japanese text intact.
---

# UI polish

Beautify by improving hierarchy, rhythm, and clarity — not by adding decoration. The design
contract is the source of truth: `docs/plan/08-design-system.md`,
`docs/plan/08a-ui-layouts.md`, `docs/ui-guide.md`, and `packages/ui/src/tokens.css`.

Pair this skill with `design-system-review` before reporting completion.

## Before touching a screen

1. Read the relevant layout section in `docs/plan/08a-ui-layouts.md` and the component row in
   `08-design-system.md` §8.5.
2. Look at the current rendered screen, not only the source. Use `pnpm screenshots` or open
   `/dev/ui`; if the app is not running, start it on a spare port.
3. Name the one problem the polish fixes: weak hierarchy, cramped rhythm, noisy metadata, an
   empty state that looks broken, inconsistent surfaces, or a control that reads as a raw input.
4. Check the screen in light and dark, at 1440 px and 390 px, with an English and a Japanese
   sample.

## Polish levers, in order

1. **Hierarchy** — page title, section title, body, metadata should have clearly different weight
   and color. Do not make everything bold or accent-colored.
2. **Rhythm** — use `--space-*` tokens consistently. Group related items; give sections breathing
   room before adding borders.
3. **Surfaces** — cards use `--bg-surface`, `--radius-lg|xl`, `--shadow-sm`. One elevation level
   per concept. No shadows on the app shell or document body.
4. **Density** — rows 28/36 px, controls 28/32/40 px. Prefer a calmer 36–48 px row over a cramped
   28 px row in content-heavy screens.
5. **Color with meaning** — accent for primary action and selection; status dots and badges for
   state. Never use color alone.
6. **Empty states** — icon, one sentence, one action. They should look intentional, not like an
   unfinished dashed placeholder.
7. **Motion** — `--motion-fast` for hover/focus only; reveal secondary affordances on hover but
   keep them reachable by keyboard and always visible on touch (`@media (hover: none)`).

## Hard rules

- No raw hex/rgb/hsl, spacing, radius, shadow, or z-index values in components. Use tokens.
- Every interactive element has default, hover, focus-visible, active, disabled, loading, and
  error/empty states where relevant.
- A control that is keyboard reachable must also be discoverable: do not make focus-only actions
  the only path to a critical operation.
- Japanese must wrap and must not clip; test long project and page names.
- Do not add gradients, illustrations, emoji, or a second accent color.
- Do not change a token value without updating `packages/ui/src/tokens.css`,
  `docs/plan/08-design-system.md`, and `/dev/ui` in the same change.
- Do not hide an action behind hover-only styling. `opacity` that becomes 1 on hover/focus and is
  always 1 under `@media (hover: none)` is acceptable.

## Tools

```bash
pnpm design:audit        # token contrast (light/dark) + raw-color scan
pnpm typecheck
pnpm lint
pnpm test:e2e            # axe and keyboard flows
pnpm screenshots         # full-page light screenshots (needs the local stack)
pnpm screenshots:dark   # dark pass into screenshots/responsive-dark/
```

If `pnpm design:audit` reports a dark-mode border or text pair below its threshold, fix the token
mapping in `tokens.css` and the contract table together; never lower the threshold to pass.

## Review loop

1. Implement one screen or one shared pattern.
2. Run `pnpm design:audit` and the package checks.
3. Render at desktop and mobile, light and dark, English and Japanese.
4. Compare before/after screenshots. Ask: is the primary action obvious, is the reading order
   obvious, is anything decorative competing with content?
5. Run the `design-system-review` checklist. Record any remaining visual debt in the sprint retro.

## Report

State the screens changed, the problem each change solved, the token/state coverage, and the
commands that passed. Include before/after screenshot paths when available.
