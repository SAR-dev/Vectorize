# Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). The T0 tasks are from Part XI §15.6 (copied verbatim in substance); W0 tasks add the operational and product decisions needed before Sprint 1. Total Week 0: about 5 dev-days of tooling (T0) plus ~3 dev-days of setup/decisions (W0), spread across the two developers.*

## 13.1 Week 0 — tooling and agent tasks (T0)

| ID | Task | Owner | Est. | Acceptance |
|---|---|---|---|---|
| T0-01 | Write `AGENTS.md` (+ `CLAUDE.md` that imports it) from Part XI §15.5 | Dev A | 0.5 d | A fresh agent session can run install, test, and lint without extra instructions |
| T0-02 | CI baseline: Biome, typecheck, Vitest, dependency-cruiser, gitleaks, CodeQL, license check | Dev B | 1.5 d | A PR importing `next` into `core` fails CI; a fake secret is caught |
| T0-03 | Install graphify, run `/graphify .` on the repo with the plan and ADRs, add `graphify claude install` | Dev A | 0.5 d | `GRAPH_REPORT.md` is generated; `graphify query` answers "where is the permission check defined?" once code exists |
| T0-04 | lefthook + commitlint + Renovate config | Dev B | 0.5 d | A bad commit message is rejected locally |
| T0-05 | Create skills `sprint-task`, `new-trpc-procedure`, `new-migration`, `adr-new`, `i18n-check` in `.claude/skills/` | Dev A | 1 d | Each skill is used once on a real task in Sprint 1 and refined |
| T0-06 | Migration hooks: block edits to merged migrations, run squawk in CI | Dev B | 0.5 d | Editing an old migration is blocked locally and in CI |
| T0-07 | `fast-check` setup with first property tests for `tokenizeForSearch` and rank generation | Dev A | 0.5 d | Properties run in `packages/core` tests |

These do not move the 20-week v1 plan: take them from the Sprint 1 buffer or do them in Week 0 (Part XI §15.6).

## 13.2 Week 0 — operational and product tasks (W0)

| ID | Task | Owner | Est. | Acceptance |
|---|---|---|---|---|
| W0-01 | Choose product name, check trademark/domain/GHCR handle, replace `@app/*` across all plan parts | both | 0.5 d | Name and scope used consistently in repo, plan and CI |
| W0-02 | Create GitHub org/repo, branch protection, CODEOWNERS, required checks, private vulnerability reporting | Dev B | 0.5 d | PRs cannot merge without CI green and one approval |
| W0-03 | Accounts: pnpm/npm, GHCR, Docker Hub (if used for base images), CodeQL, Renovate, docs host | Dev B | 0.5 d | All credentials in a team password manager; none in `.env` or git |
| W0-04 | Add LICENSE (AGPL-3.0, ADR-001), README stub and ADR-001/ADR-002 drafts | Dev A | 0.5 d | License present; ADRs link from [Part X](14-appendices.md) |
| W0-05 | Local dev loop: `pnpm install`, `.env.example`, `docker compose -f docker/compose.dev.yml up -d postgres mailpit`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev` | Dev A | 0.5 d | Works from a clean machine in < 10 min; Mailpit shows magic links on :8025 |
| W0-06 | Calendar: sprint dates, phase gates, demo/retro slots, graphify `--update` reminders, security-review slots | both | 0.25 d | 10 v1 sprints, post-v1 Jira, and 7 gates on both calendars |
| W0-07 | Recruit 2–3 pilot teams (one with Japanese content, one with Confluence to migrate); send save-the-date | both | 0.25 d | At least one pilot confirmed for Sprint 9 and one for Sprint 11; Jira migration is post-v1 |
| W0-08 | Decide optional tooling deferrals (knip, Stryker cadence, Trivy/Syft, docs engine) and log the decision | both | 0.25 d | Decision log entry in [Part X](14-appendices.md) |

## 13.3 Day 1 (Monday of Sprint 1)

Morning, both developers:

- [ ] Confirm repo access, CI green on an empty PR, and that a deliberately bad commit is rejected (T0-04).
- [ ] Read the plan index together: [docs/plan/README.md](README.md) → Part I §1–§2 → [Part V](09-roadmap.md) Sprint 1 → [Part V-a gates](09a-phase-roadmap.md).
- [ ] Start an agent session with no extra instructions and verify it can install, test and lint (T0-01 acceptance).
- [ ] Create the Sprint 1 issues from the table in Part V with IDs S1-01…S1-13; assign owners and estimates.
- [ ] Agree on the definition of ready and review SLA from Part VI §10.1–§10.3.
- [ ] Verify `graphify query "where is the permission check defined?"` returns a sensible starting answer once `core` exists (re-run after S1-04).
- [ ] Check the cut line (Part I §2.3) and the "never cut" list out loud; nobody should discover them mid-sprint.

End of day:

- [ ] Dev A has S1-03/S1-04 (schema + `core`) started; Dev B has S1-01/S1-02 (monorepo + config/Compose) started.
- [ ] The demo date for Sprint 1 is on the calendar; the Gate M1 checklist is visible in the tracker.

## 13.4 Done-before-Sprint-1 checklist (single view)

- [ ] Product name chosen; all parts updated (W0-01)
- [ ] Repo, branch protection, required checks, security reporting (W0-02)
- [ ] License, README stub, ADR-001/002 (W0-04)
- [ ] Local stack works in < 10 min with Mailpit (W0-05)
- [ ] `AGENTS.md`/`CLAUDE.md`, skills, hooks, CI guards, graphify (T0-01…T0-07)
- [ ] Sprints and gates on the calendar; pilots recruited (W0-06, W0-07)
- [ ] Optional-tooling decisions logged (W0-08)
- [ ] Sprint 1 issues created with owners, estimates and AC references
