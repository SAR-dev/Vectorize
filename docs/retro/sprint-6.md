# Sprint 6 — search, palette, preferences, and screenshot tooling (closed)

**Status:** closed on 2026-12-02. Search correctness, permissions, preferences, and the demo capture
script are covered by unit, integration, and Playwright tests.

## Shipped

- `tokenizeForSearch` in `packages/core`: NFKC, lowercase, CJK bigrams, one-character CJK tokens,
  Latin identifiers, and no stemming. `buildSearchQuery` builds phrase (`<->`) and prefix (`:*`)
  queries and reports the one-character CJK hint.
- `search()` service: issues and pages in one ranking pipeline, weighted title/body vectors,
  issue-key lookup, project/space/assignee/date filters, permission joins, snippets, and
  offset pagination without leaking a total count.
- Application-written `search_title` / `search_body` for issue and page create/update/version
  restore paths.
- `search:reindex` CLI; idempotent rebuild of all issue/page search columns.
- `/search` page with type/project/space/assignee/updated filters, pagination, Japanese hint,
  highlighted snippets, and accessible result links.
- Command palette: 150 ms debounced live search, issue-key results, recent items in localStorage,
  and direct navigation to issues/pages.
- Issue links from search open the detail panel through `?issue=<id>`.
- Notification preferences: per-event in-app on/off and email instant/digest/off, stored in
  `users.prefs`; bell/list/unread count respect in-app choices; the instant email worker respects
  email modes.
- Page/issue editor file and image insertion through the upload API; attachment nodes render as
  download links.
- Local-storage orphan job (`files:orphans`) removes unreferenced files older than the cutoff.
- Demo seed now includes the `DOCS` space, Japanese pages, and six demo issues; seeding rebuilds
  search columns.
- Screenshot script (`pnpm screenshots` / `pnpm screenshots:seed`) captures 14 main pages using the
  seeded workspace, including Japanese search and a mobile list.

## Evidence

- Japanese fixtures: `設計`, `設計書`, `システム設計`, `ｼｽﾃﾑ`, and `システム` find
  `システム設計書の更新`; `設書` does not.
- English: `onboard` prefix-matches `Onboarding`; `running` does not match `Run fast`.
- Private projects/spaces never appear for outsiders; no count or `nextOffset` leak.
- Pagination returns distinct pages and no total count.
- Reindex is idempotent and rebuilds 100,132 issues + 41 pages in ~10 s locally.
- Large-seed search benchmark: p50 ~5 ms, p95 ~200 ms (target < 400 ms).
- Playwright covers search, the one-character hint, palette results, and notification preferences.
- Full gate: typecheck, 109 core tests, lint, boundaries, build, 11 Playwright tests.

## Decisions

- Saved filters stay **personal** in v1. Sharing/team filters remains a cut-line item; there is no
  hidden sharing mode.
- Search ranking caps the candidate set to the 5,000 most recently updated matches before
  `ts_rank_cd`. This keeps pathological repeated terms under budget without adding a second index
  service. The trade-off is documented here rather than silently changing ranking semantics.
- Digest email remains cut-line. Preference choices are stored and honored; digest-only events stay
  in-app for now.

## Follow-ups

- Daily digest email and unsubscribe links.
- Per-space saved filter sharing (cut-line).
- Search synonyms/stopwords if real content shows noisy common terms.
- Durable production storage for uploads and the orphan job outside local disk.
- The screenshot script expects Mailpit for local login; production/demo capture uses the same
  magic-link path.
