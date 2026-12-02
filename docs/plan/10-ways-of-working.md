# Project Plan — Part VI: Ways of Working and Quality (section 10)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). Two developers, async-first, small batches, test-first on risky areas. Part XI §15.7 adds the AI-specific definition-of-done items.*

## 10.1 Sprint cadence (2 weeks)

| When | What | Duration |
|---|---|---|
| Monday, sprint start | Planning: pull ready tasks from [Part V](09-roadmap.md) up to 16 d capacity; confirm the sprint goal and the gate it feeds | 1 h |
| Daily | Async standup in the tracker: what moved, what is blocked, what is next. One 10-minute voice call only if blocked | 10 min |
| Wednesday | Mid-sprint check: burnup against planned days; if > 60% of capacity remains with 5 days left, re-scope with the phase gate rules | 15 min |
| Friday, sprint end | Demo (working software, not slides), retro (one keep / one change), phase gate if this sprint closes a phase | 1 h |
| Friday | `security-review` skill run, graphify `--update`, CI green, docs touched by this sprint updated | 30 min |

Both developers are in the same timezone for the pilot period; if that changes, core overlap hours are 10:00–12:00 in `INSTANCE_TIMEZONE` and everything else is written down.

## 10.2 Task lifecycle and definition of ready

`Backlog → Ready → In progress → Review → Done`. A task is **Ready** when:

- The ID, owner, estimate and AC reference exist in Part V and in the tracker.
- Behavioral questions are answered by [Part II](06-feature-specifications.md) (or [Part III](07-importers.md) for imports) — no design decisions are made mid-task.
- Test fixtures/data are available (sanitized fixtures for importers, Japanese text for UI/editor/search/email/files).
- It fits in one sprint; otherwise split it.

Use the `sprint-task` skill (Part XI §15.4): it reads the task and AC, lists files to touch, implements, and checks each AC box before reporting. It refuses work outside the task ID.

## 10.3 Branches, commits, reviews

- Trunk-based: short-lived branches (`feat/S2-02-issues-service`, `fix/S4-03-ime-enter`), squash-merge into `main` via PR.
- Conventional Commits are enforced locally by lefthook + commitlint (Part XI §15.3). Squash-merge keeps `main` linear.
- A PR is small (< ~400 changed lines), has one purpose, links its task ID, ticks the AC boxes, and says how it was tested. New procedures include an authz test (allowed / forbidden / not found).
- Review SLA: first comment within 24 working hours. Reviewer checks behavior against the AC, the dependency rules (§3.3), transaction/event correctness (§4.1), authz, and Japanese behavior — not just style (Biome handles style).
- `boundary-reviewer` and `authz-reviewer` subagents (Part XI §15.4) run read-only before the human review; their output is a comment, not an approval.
- Humans own `core/permissions`, migrations, importer idempotency, and the security baseline line by line (Part XI §15.1 rule 3).

## 10.4 Testing strategy

| Layer | Tool | What it proves |
|---|---|---|
| Unit | Vitest | Pure functions: `tokenizeForSearch`, `layoutGantt`, query parser, rank generation, workflow engine, converters |
| Property | fast-check | NFKC/bigram invariants, rank ordering never collides, parser round-trip, `toMarkdown`/`fromMarkdown` round-trip, `layoutGantt` determinism |
| Integration | Vitest + Testcontainers (Postgres) | Services, transactions, `issue_events`/notifications in the same transaction, number allocation under 50 parallel creates, migration tests incl. Japanese `search_vector` |
| Authz | Generated matrix + Stryker (weekly, `core/permissions` only) | Every procedure's `can()` path; mutation testing proves the tests fail when `can()` is broken |
| Contract | Zod schemas shared by tRPC | Input validation is the same on client and server; no `any` in router inputs |
| E2E | Playwright | Login/verify, create→board→sprint, editor with simulated IME, two-context conflict, page restore, imports via fixture, Japanese filenames, `/dev/ui` in light/dark |
| Accessibility | `@axe-core/playwright` | Zero violations on gallery and key pages; keyboard-only drag and drop |
| Visual | Playwright screenshots of `/dev/ui` | Light, dark, compact, Japanese sample; deterministic |
| Load | k6 on the large seed | 6.15 budgets: list/board first data < 300 ms, detail < 150 ms, search < 400 ms, move < 100 ms, 60 fps list scroll |
| Migration safety | squawk + restore drill | Forward-only, no locking mistakes; `pg_dump`/`pg_restore` rehearsed in CI and again on the release image |
| Security | gitleaks, CodeQL, license check, dependency-cruiser | No secrets, no injection/unsafe file handling, no incompatible license, no boundary drift |

**Test-first areas** (no compression, even when behind schedule): auth tokens/sessions (6.1), authz matrix (6.2), query parser injection (6.5), IME Enter guard (6.7), optimistic locking (6.4/6.8), importer idempotency and secrets (§7.6–§7.7), backup/restore.

## 10.5 Definition of done

Every PR (from Part XI §15.7):

- [ ] Task ID and AC boxes referenced in the PR description.
- [ ] CI green, including boundaries, migration lint, license and secret scans.
- [ ] New or changed procedure has an authz test.
- [ ] UI changes checked in light, dark, and with Japanese text.
- [ ] If AI-assisted: the author has read and understood every line; AI use is never a reason to skip review.
- [ ] Graph refreshed (`graphify --update`) at sprint end, not per PR.

Every sprint additionally: demo recorded, retro action assigned to a named person, phase gate decision logged when applicable, docs and ADRs updated in the same PR as the change.

## 10.6 Security baseline (checklist for every sprint end)

Run via the `security-review` skill; the human reviewer signs off on the first five items.

1. **Authorization:** every tRPC procedure resolves the session and calls a `core` service that uses `can()`. No resource is reachable without an effective role. Missing role returns `NOT_FOUND`, never `FORBIDDEN`, except where §4.1 says otherwise.
2. **Data leaks:** private projects/spaces absent from lists, search results and counts, notifications, autocomplete, and `entity_links` chips. No count leaks hidden items.
3. **Input:** all inputs Zod-validated; query parser emits only whitelisted, parameterized SQL; injection strings are treated as text.
4. **Files:** multipart size cap; content type sniffed from bytes; HTML/SVG served as attachment with `nosniff`, `Content-Security-Policy: sandbox`, `Cache-Control: private`; download checks parent access on every request; Japanese filenames use `filename*=UTF-8''...` (6.12).
5. **Secrets:** `APP_SECRET`, SMTP URL, Atlassian token never in git, logs, `import_runs.config`, pg-boss payloads, or fixtures. gitleaks clean. Imported credentials encrypted with AES-256-GCM and deleted on run end (7.7).
6. **Auth flow and token leaks:** magic-link GET does not consume; code lockout after 5; expired/consumed/deactivated tokens rejected generically; cookie flags asserted; unknown-email parity. `/login/verify` and any URL carrying a token or code send `Referrer-Policy: no-referrer`; auth pages load no third-party assets, analytics, or fonts, so a token cannot leak through a referrer or an external request.
7. **Rate limits:** login, uploads, search backed by `rate_limits`; nightly purge works.
8. **Headers/transport:** HTTPS assumed; HSTS enabled; `__Host-sid` cookie has `Secure`, `HttpOnly`, `SameSite=Lax`, and no `Domain`. Send a CSP with `default-src 'self'`, nonce-based `script-src` and `style-src`, `img-src 'self' data: blob:`, `connect-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, and `form-action 'self'`; never `unsafe-eval`, and any other relaxation needs an ADR. Also send `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` globally. No mixed content; no external network calls beyond SMTP/S3/Atlassian (6.15).
9. **CSRF and state changes:** no state-changing GET. Every mutation (tRPC, route handlers, sign-out, import start/cancel) checks `Origin` and `Sec-Fetch-Site` against `APP_URL` and rejects a missing or mismatched origin; server code validates content type. No credentialed CORS; cookies are `SameSite=Lax` or stricter. A cross-site form or fetch that reaches a mutation must fail.
10. **Observability:** structured logs with request IDs; no secret or full import response body logged; slow query log over 200 ms; job failure counters visible in admin health.
11. **Recovery:** migrations under advisory lock; backup/restore drill passes; one active-sprint constraint and other DB invariants hold.

## 10.7 Pilot and release

- **Pilot candidates:** 2–3 teams of 10–50 people, at least one with Japanese content and one migrating from Confluence. Recruit in Week 0; confirm access in Sprint 9. Jira migration is post-v1.
- **Onboarding:** each pilot gets a 30-minute session, the install docs, and a shared feedback channel. Their data is real but stays in their own instance; no production data is pasted into issues, chats, or AI tools.
- **Triage:** pilot feedback goes to the tracker with labels `pilot`, `severity`, and the affected task ID. Severity 1 (data loss, authz bypass, importer creating duplicates) blocks release and is fixed in S11-02/S11-03 buffers.
- **Release:** Sprint 10 is feature-complete; Sprint 11 is bug-fixes only plus release engineering. Versioning follows release-please from Conventional Commits; images are published to GHCR for amd64 + arm64 with an SBOM and a scan (Part VII §11.5).
- **Upgrade rehearsal:** migrate from the previous release image on a copy of the large seed, then restore a backup into it (S11-06). A release without a rehearsed upgrade is not a release.

## 10.8 Velocity, estimates, and scope control

- Track planned vs completed dev-days per sprint for three sprints before adjusting estimates. No story points in the tracker for the plan itself; the product supports points or hours per project (Part I §1).
- If a sprint uses > 50% of its buffer twice in a row, the phase gate decides a cut from Part I §2.3; do not silently absorb it by overtime.
- New ideas go to the v1.1/v2 backlog (OIDC SSO, public REST API/Yjs, opt-in AI; Jira importer is the first v2 epic). A scope change requires an ADR from [Part X](14-appendices.md) and an update to the affected part in the same PR.
- "Done" means the AC is demonstrated on the running app, not that the branch is merged.
