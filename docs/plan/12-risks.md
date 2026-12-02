# Project Plan — Part VIII: Risks (section 12)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). This register replaces the empty section 12 referenced by Part XI §15.9. Each risk has an early signal, a mitigation, and an owner; gates are in [Part V-a](09a-phase-roadmap.md).*

## 12.1 Risk register

Likelihood and impact are Low / Medium / High. "Signal" is what tells us the risk is becoming real.

| ID | Risk | Like. | Impact | Early signal | Mitigation | Owner |
|---|---|---|---|---|---|---|
| R-01 | v1 Confluence importer encounters real Atlassian data shape we did not fixture (new storage/ADF nodes, odd macros, rate-limit headers) | High | High | First preview on a pilot tenant shows unmapped items or repeated 429s | Bounded client with backoff; dry-run report lists every unmapped item; `importer-fixture` keeps awkward edges; partial failures as `import_items` rows; one sprint reserved for Confluence; Jira is post-v1 | Dev B |
| R-02 | v1 Confluence importer is not idempotent; rerun duplicates comments, attachments, links or versions | Medium | High | Second fixture run creates any row | Unique `external_source`/`external_id` indexes; `importer-idempotency` skill runs twice on every fixture; **never cut**; sign-off at Gate M5 | Dev A |
| R-03 | Credentials leak via logs, config, job payloads or committed fixtures | Medium | High | gitleaks hit; secret found in a report JSON | AES-256-GCM `import_secrets`, delete on run end; no secret in `import_runs.config`/pg-boss/logs; sanitized fixtures; gitleaks hook + CI; human review at Gate M5 | Dev B |
| R-04 | CJK search produces false positives or misses Japanese queries | Medium | High | `設計書` not found, or `設書` found, in fixture tests | ADR-002 tokenizer with bigrams + `<->` phrase queries; fixture AC in §6.10; fast-check properties; `cjk-qa` subagent; feature frozen at Gate M4 | Dev A |
| R-05 | Japanese IME breaks Enter shortcuts in create, filter, comment, editor and slash menus | High | Medium | Playwright composition test submits mid-composition | `event.isComposing`/keyCode 229 guard centralized in one helper; IME test in S2-07 and S4-03; Japanese E2E in S10-06 | Dev A |
| R-06 | Optimistic locking / concurrent edits lose content or conflict banner misses a save | Medium | High | Two-context Playwright test overwrites instead of `CONFLICT` | `version` column on issues/pages; conflict banner with Review/Overwrite; no silent merge; test-first in S2-08 and S5-04 | Dev B |
| R-07 | Authz hole: missing `can()` in a procedure or private resource leaks via search/counts | Low | Critical | Authz matrix or Stryker run fails; restricted item in results | Generated authz test per procedure (allowed/forbidden/not-found); `authz-reviewer`; `NOT_FOUND` for no-role; permission join in search; weekly Stryker; security review every sprint | Dev A |
| R-08 | Performance budgets missed on large seed (100k issues, 10k pages) | Medium | Medium | k6 p95 exceeds 300/150/400 ms or list drops frames | Keyset pagination, virtualized rows, covering indexes, `EXPLAIN` assertions, windowed Gantt; k6 from Sprint 3; tuning sprint 10; cut features rather than budgets | Dev B |
| R-09 | Schedule slips because the Confluence importer and IME take longer than estimated | High | Medium | Two consecutive sprints burn > 50% of buffer | 29 d v1 buffer; Jira importer already moved post-v1; phase gates with cut line (Part V-a); cut Confluence version history and Gantt drag-to-link first; never cut idempotency, authz, backups, security | both |
| R-10 | Scope creep from AI-assisted speed ("it is easy to add") | Medium | Medium | PR touches a feature without a task ID or ADR | One task ID per PR; `sprint-task` refuses out-of-task work; scope changes only at gates with an ADR; large generated PRs without a task are rejected (Part XI §15.8) | both |
| R-11 | AI-generated code drifts from architecture or skips `can()` | Medium | High | dependency-cruiser or `boundary-reviewer` flags a violation in review | dependency-cruiser in CI; `authz-reviewer`; authz test per procedure; humans own `core/permissions`, migrations, importers; AGENTS.md in every session | Dev A |
| R-12 | Plan and code diverge because an assistant follows an older copy of the plan | Medium | Medium | PR contradicts a spec section or references a removed task ID | `AGENTS.md` points to `docs/plan/README.md`; ADR for changes to sections 3–5; update the affected part in the same PR; graphify is a map, not proof | both |
| R-13 | Graph stale or over-trusted, leading to a bad refactor | Medium | Low | Refactor based on a graph edge that does not exist in code | `graphify --update` at sprint end; verify findings in code; navigation only | Dev A |
| R-14 | Real data pasted into AI tools or MCP servers (privacy breach, conflicts with 6.15) | Low | Critical | A fixture contains a real email, tenant URL or body text | `importer-fixture` sanitizes; MCP read-only on dev data only; gitleaks; explicit rule in CONTRIBUTING and AGENTS.md | both |
| R-15 | Tool/token costs creep up from agents and graph builds | Medium | Low | Weekly graph or skill usage grows without benefit | Graph per sprint, not per commit; scope skills narrowly; optional tools deferred to v1.1 | Dev B |
| R-16 | Dependency license surprise (Tiptap Pro, AGPL conflict) becomes a release blocker | Medium | High | License check fails a PR late in the project | License check in CI from Week 0 (T0-02); MIT-only Tiptap extensions; approved-dependency list; review new direct deps against ADR-001 | Dev B |
| R-17 | Pilot reveals onboarding friction (Docker, SMTP, magic-link config) | Medium | Medium | Pilot cannot reach a working app in 10 minutes | 10-minute setup target in §4.3 with Mailpit; 30-minute onboarding session; install docs tested from a clean machine in S11-04; pilot recruited in Week 0 | Dev B |
| R-18 | Single maintainer availability (illness, departure) stalls the 2-person plan | Low | High | One developer unavailable for > 1 week | Everything in files (plan, ADRs, AGENTS.md, skills); paired review on security-critical areas; no tribal knowledge; buffer in Sprints 10–11 | both |

R-10…R-16 include the new risks from Part XI §15.9; R-09 and R-17 are schedule/adoption risks carried from v2.

## 12.2 Escalation rules

- **Signal observed:** the owner writes it in the tracker with the risk ID and the evidence; the other developer reviews within a day.
- **Impact High or Critical:** raise at the next daily call, not at the sprint end; pause the affected work if it concerns authz, credentials or data integrity.
- **Gate effect:** any open High risk is a "no-go" for that gate until mitigated or explicitly accepted by both maintainers and logged in the decision log ([Part X](14-appendices.md)).
- **Cut-line interaction:** a cut may reduce a risk's likelihood but never removes a "never cut" item: permissions tests, importer idempotency, backup/restore, security review (Part I §2.3).

## 12.3 Residual risks accepted for v1

Accepted deliberately, documented in release notes and docs (Part VII §11.5):

- No Jira custom fields, automations, Confluence restrictions or unsupported macros in imported content (reported only).
- No real-time collaborative editing (optimistic locking with `version` instead).
- No SSO/SAML/LDAP, public REST API, plugin system, native mobile apps or in-product AI.
- Gantt is desktop-only; burndown, email digest, per-space templates, shared filters, page diff and Markdown import sit on the cut line and may not ship.
- Confluence version history may be reduced to the latest version if the cut line is invoked (item 1).
