# UI flow implementation progress — 2026-12-04

Source plan: [`2026-12-04-jira-flow-comparison.md`](./2026-12-04-jira-flow-comparison.md).
Design skill: `tasteskill` / `design-taste-frontend` (installed under `.agents/skills/`;
only its local written guidance is used — no external assets or scripts).

## Status legend

- `[ ]` not started
- `[~]` in progress / partial
- `[x]` implemented and checked
- `[!]` blocked or intentionally deferred with a reason

## P0 — core flow

- [x] **UX-01** Project shell, `/p/[key]` Summary, project sidebar, project switcher
- [x] **UX-02** Home rebuilt as For you (assigned, due soon, mentions, starred, worked on, viewed)
- [x] **UX-03** Issue-detail continuity (panel → full page → return to origin)
- [x] **UX-04** Backlog rebuilt as a planning surface
- [x] **UX-05** Board sprint header, quick filters, card menu, per-column create
- [x] **UX-06** Global Create + project switcher
- [x] **UX-07** Projects directory as launcher (starred/recent, open Summary)

## P1 — daily speed

- [x] **UX-08** List: basic filter builder, advanced query, column/field visibility, J/K
- [x] **UX-09** Timeline interactions (move/resize/create/dependency warning)
- [x] **UX-10** Create issue: create another, description, more fields, global entry
- [x] **UX-11** Search: recent/starred, saved views, basic/advanced
- [x] **UX-12** Notifications inbox tabs, unread filter, bulk read
- [x] **UX-13** Space context shell and switcher
- [x] **UX-14** Settings navigation in project/space shell

## P2 — consistency and polish

- [~] **UX-15** Shared page header pattern
- [~] **UX-16** Per-page empty/loading/error states
- [x] **UX-17** Mobile project nav drawer and sticky primary action
- [x] **UX-18** Keyboard map (`c`, `g`, `j/k`, `[`, `?`)
- [~] **UX-19** Shared density/card-field settings

## Verification

- [x] `pnpm lint`
- [x] `pnpm typecheck`
- [x] `pnpm test`
- [x] `pnpm build`
- [x] `pnpm boundaries`
- [x] `pnpm design:audit`
- [x] Light/dark desktop/mobile screenshot review
- [x] Japanese text review (seed data + editor fixtures)

## Notes / decisions

- Keep the calm, document-first visual language. Borrow Jira's flow hierarchy, not its density or
  enterprise chrome.
- The project shell is the structural change; content views should stop duplicating tabs/headers.
- Rebuilds: Home, Backlog, project layout. Everything else is a targeted change.
