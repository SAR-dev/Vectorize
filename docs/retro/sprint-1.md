# Sprint 1 — demo, retro, and security review

**Sprint goal:** two developers can build together; CI enforces the rules; a person can sign in by
magic link and create a project with a default workflow in under 30 seconds.

**Result:** met, with the graphify tooling item documented as a Sprint 2 follow-up.

## Demo script (working software)

1. Open `/login`, enter an allowed address, and show the generic "if this address can sign in"
   response.
2. Open Mailpit at `:8025`, open the magic link. Show that a scanner-style GET leaves the link
   usable, press the confirmation button, and land on `/`.
3. Repeat with the six-digit code from the same email; then enter five wrong codes and show the
   lockout.
4. Open `/settings/profile`: show the active sessions, the current-device badge, "Sign out
   everywhere", and the English/日本語 selector.
5. Open `/projects`, choose **New project**, accept the auto-suggested key, keep **Simple**, and
   create it. Show the project row and the three default statuses created with it.
6. Open `/dev/ui` and show the token gallery in light/dark.

## What shipped

| Task | State |
|---|---|
| S1-01 workspace, Turbo, Biome, dependency-cruiser | Done |
| S1-02 env validation, Compose, health, migration entrypoint | Done |
| S1-03 identity/project/workflow/issue schema, first migration, seed | Done |
| S1-04 `AppError`, `can()`, transactions, UUIDv7, event convention | Done |
| S1-05 tRPC context/router, Testcontainers harness | Done |
| S1-06 passwordless tokens, codes, sessions, rate limits, invite/deactivate, parity | Done |
| S1-07 login, verify, profile sessions, Mailpit/DEV_LOG | Done |
| S1-08 project create dialog, default workflow, creator admin, access | Done |
| S1-09 Simple/Dev/Bug triage templates, transition engine, `resolved_at` | Done |
| S1-10 next-intl, `en`/`ja` catalogs, locale field and selector | Done |
| S1-11 app shell, sidebar, tokens, `/dev/ui` | Done |
| S1-12 first graph build / decision | Report committed; graphify extraction deferred (no CLI/provider in this environment) |
| S1-13 demo, retro, security pass | This document |

## Test evidence

- `pnpm test`: unit tests for config, errors, authz, tokens, project keys, workflow templates, and
  a disposable-Postgres integration suite (Testcontainers) for auth, sessions, rate limits,
  project creation, visibility, and transitions.
- `pnpm test:e2e`: Playwright covers scanner-safe GET → POST consumption, cookie flags, five-code
  lockout, code login, profile session view, and project creation.
- `pnpm typecheck`, `pnpm lint`, `pnpm boundaries`, and `pnpm build` are part of the sprint gate.
- Manual timing parity for known vs unknown addresses stayed inside the 50 ms acceptance window
  (24–53 ms local).

## Retro

**Keep:** the core-first split. Putting tokens, eligibility, sessions, project creation, and
workflow rules in `packages/core` made the integration tests meaningful and kept Next.js thin.

**Change:** write the "invalid attempt must commit" test at the same time as the lockout code. The
first implementation rolled the attempt counter back with the thrown error; the integration test
caught it, but designing the return type first would have avoided the detour.

**Action (Sprint 2):** add `ratelimit:purge` to the worker and cover the nightly purge, then run the
first real graphify extraction on the expanded `core`/`db` code.

## Security review (Sprint 1 scope)

| Check | Result |
|---|---|
| 1. Authorization | `projects.create` is a protected procedure; `projects.list` returns only resources the session can see. Missing auth cannot create. Full `can()` table-driven matrix remains S2-01 by plan. |
| 2. Data leaks | Private projects are absent from lists for non-members; instance admins see them. Covered by an integration test. No hidden counts are exposed. |
| 3. Input | Zod validates env and every tRPC input; Drizzle parameterizes SQL; project keys are regex-validated and reserved keys rejected. |
| 4. Files | Not in scope this sprint. |
| 5. Secrets | `.env` is ignored; gitleaks runs in CI; `APP_SECRET`, SMTP URLs, and tokens are never logged. The request path does not log email addresses. `MAIL_DEV_LOG` prints the link/code only in development. |
| 6. Auth flow and token leaks | GET does not consume, POST consumes once, five wrong codes lock, expired/consumed/deactivated tokens return the generic message, and cookie flags are asserted in Playwright. `/login` and `/login/*` send `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`, and `X-Content-Type-Options: nosniff`. Auth pages load no third-party assets. User-controlled names are HTML-escaped in email. |
| 7. Rate limits | Login (5/address/hour, 30/IP/hour) and verify (20/IP/10 minutes) use the `rate_limits` table. Nightly purge is the named Sprint 2 follow-up. |

## Follow-ups

1. Implement and test `ratelimit:purge` in the worker.
2. Install graphify and run the first model-backed extraction; update `GRAPH_REPORT.md`.
3. Replace `listProjects()`'s ad-hoc visibility predicate with the shared `can()` access helper when
   S2-01 builds the full role matrix.
4. Add project detail and board surfaces in Sprint 2; the status list is already the board column
   contract.
