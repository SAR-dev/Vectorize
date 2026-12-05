---

name: jira-parity
description: Use when planning, implementing, or reviewing Jira-like page flows or functionality in Vectorize (create issue, list, board, backlog, sprints, issue detail, summary, timeline).
---

# Jira parity workflow

Move Vectorize toward Jira-like flows without copying Jira's configuration depth, UI assets, or
wording. Work in vertical slices: domain rule → data → UI → i18n → tests → docs.

## Read first

- `docs/ui-jira-fix-plan.md` — the current 5-phase Jira-flow plan.
- `docs/ui-audit-jira-flow.md` — problems found, by priority.
- `docs/audit/2026-12-04-ui-progress.md` — what is already done.
- `docs/future-features.md` — Jira capability matrix and P0–P3 backlog.
- `docs/features.md` and `docs/limitations.md` — shipped state and known gaps.
- `docs/ui-guide.md` and `packages/ui/src/tokens.css` — the UI contract.
- `docs/deferred.md` — explicitly deferred work and release-hardening items.
- `docs/jira-parity/README.md` — increment status and spec index.

## Use the graph first

Run `graphify query "<question>"` before broad exploration. Use `graphify path` for route →
procedure → service relationships and `graphify explain` for a concept. Put the same
"query graphify first" instruction in every code-exploring subagent prompt.

## Hard rules

- Tokens only. No raw colors, spacing, radii, shadows, or z-index values.
- Do not run `shadcn init` or introduce a second CSS-variable set. Port missing primitives into
  `@app/ui` and map them onto `packages/ui/src/tokens.css` / `theme.css`.
- Domain rules belong in `packages/core`; data in `packages/db`; `apps/web` only orchestrates.
- Every new procedure gets an authorization test. Missing access is `NOT_FOUND`, not `FORBIDDEN`.
- English and Japanese are equal layout cases. Test long labels, IME, and both themes.
- Do not copy Jira proprietary text, icons, or assets. Match behavior, not branding.
- Do not add a setting without a written justification in the same change.
- Update the affected doc when behavior or scope changes.

## Workflow

1. **Locate the flow.** Find the route, tRPC procedure, core service, and tables involved. Note the
   current behavior and every file that renders it.
2. **Write the acceptance criteria first.** Put them in `docs/jira-parity/acceptance-criteria.md`
   (create it with the first slice) or extend `docs/features.md`. No implementation without a
   testable AC.
3. **Implement the domain rule first.** Put invariants in `packages/core` with unit tests. Add the
   migration only when the data model actually changes, and never edit a merged migration.
4. **Implement the UI with `@app/ui`.** Migrate raw `className="btn|input|badge|card"` usages in
   the files you touch to the shared primitives. Do not leave a touched screen on raw classes.
5. **Test the slice.** Core unit tests, authz/not-found integration tests, and an e2e flow for the
   user path. Include EN/JA, keyboard, and IME where relevant.
6. **Verify.** Run `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm design:audit`, and the
   relevant Playwright flow. Run the `design-system-review` skill for visual changes.
7. **Record.** Update the progress doc, gap table, and limitations. Run `graphify update .`.

## Default slice order

1. Entry points and issue detail (create issue, `/browse/KEY`, shared properties, panel/page parity).
2. Sprints (backlog sections, start/complete, board active-sprint scope).
3. Lists, cards, rows (lozenge status, inline edit, quick-add, board cards, responsive collapse).
4. Summary, timeline, navigation (consistent "open" counts, month axis, one project identity).
5. Functionality gaps from `docs/future-features.md` P0/P1, one written spec per item.

Do not start a later slice while an earlier P0 flow is broken. Do not batch all 47 UI files into
one change; keep each slice reviewable.

## Definition of done

- [ ] Acceptance criteria written and linked.
- [ ] Core rule and authorization test in place.
- [ ] Touched UI uses `@app/ui`; no new raw class or raw token value.
- [ ] EN/JA checked at 1440, 768, and 390 px; light and dark.
- [ ] Keyboard flow and reduced motion checked.
- [ ] e2e or integration test covers the user path.
- [ ] `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm design:audit` pass.
- [ ] `docs/features.md`, `docs/limitations.md`, and progress docs updated.
- [ ] `graphify update .` run.

## Report

State the slice, the acceptance criteria, the files changed, the tests and commands that passed,
screenshots for visual changes, and any gap intentionally left for a later slice.
