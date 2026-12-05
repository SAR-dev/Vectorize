# Implementation plan — remaining phases

Status: living delivery checklist. This replaces the former `ROADMAP.md`, `docs/plan/`, and
`docs/roadmap.md`. It keeps only what is needed to finish v1 and sequence post-v1 work; the
behavioral contract now lives in the shipped-state docs listed at the end.

## Where things stand

Vectorize is a self-hosted issue tracker and wiki for teams of roughly 10–50 people. Phases 0–5
(Week 0 through the Confluence importer) are complete: Sprints 1–7 and 9 are closed and their retros
are in `docs/retro/`. **Phase 6 (Sprints 10–11: hardening, pilot, v1.0 release) remains.**

See `docs/features.md` for the implemented inventory, `docs/limitations.md` for known gaps, and
`docs/architecture.md` for the system design.

## Rules

1. A task is ready only when its acceptance criteria are unambiguous. Write the test first when the
   task is security-, IME-, or importer-related.
2. Every sprint ends with a demo, a retro, an authorization/security review, CI green, and
   `graphify update .`.
3. Apply the cut line only at a phase gate, never task by task.

**Never cut:** permissions tests, importer idempotency, backup/restore, security review.

**Cut in this order if the schedule slips:** Confluence page version history → Gantt
drag-to-link → burndown → email digest → per-space templates → shared saved filters → page diff →
Markdown import.

**Gate rules:** the gate is a 30-minute meeting on the Friday that closes the phase. Decide
**go / go-with-cuts / no-go**. `go-with-cuts` means taking the next cut-line item; `no-go` means one
more sprint on the same phase and an early, sliding release date. Only gates change scope.

## Phase overview

| Phase | Name                         | Sprints | Weeks | Outcome                                                          |
| ----- | ---------------------------- | ------- | ----- | ---------------------------------------------------------------- |
| 0     | Setup and foundations        | Week 0  | 1     | Two developers can build; CI enforces the rules                  |
| 1     | Core platform and auth       | 1       | 2     | Sign in, create a project, create an issue                       |
| 2     | Issue tracking               | 2–3     | 4     | List, board, backlog, query language, sprints                    |
| 3     | Knowledge and collaboration  | 4–5     | 4     | Editor, comments, notifications, files, spaces, pages            |
| 4     | Discovery and migration prep | 6–7     | 4     | CJK search, palette, Gantt, importer client, idempotency harness |
| 5     | Confluence migration         | 9       | 2     | Confluence Cloud importer shipped and proven idempotent          |
| 6     | Hardening and release        | 10–11   | 4     | Japanese complete, budgets met, pilot done, v1.0 published       |

Milestones: M0 repo/CI ready, M1 first sign-in + project + issue, M2 issue tracking usable, M3 wiki
and collaboration complete, M4 search and migration harness proven, M5 Confluence importer working on
real data, M6 feature-complete and hardened, M7 v1.0 released.

## Completed phases (reference)

- **Phase 0 — Week 0:** monorepo, CI, skills, hooks, architecture guards, graphify, product name.
- **Phase 1 — Sprint 1:** config, Docker Compose, migrations, `core`, tRPC, magic-link auth,
  project create with default workflow, i18n shell, `/dev/ui`.
- **Phase 2 — Sprints 2–3:** issues service, list, workflow editor, query language, filter bar,
  detail panel, links, labels, bulk actions, board with accessible drag and drop, sprints, backlog,
  rank service, trash, activity feed, large seed and k6 harness.
- **Phase 3 — Sprints 4–5:** Tiptap schema and interactions, mentions/references with IME guard,
  autosave, comments, notifications and coalesced email, files, spaces, page tree, versions, templates,
  export.
- **Phase 4 — Sprints 6–7:** CJK search, palette, notification preferences, attachment polish, Gantt
  layout/SVG/drag/dependencies, Atlassian client, sanitized fixtures, import runs/secrets/SSE, shared
  ADF converter, idempotency harness.
- **Phase 5 — Sprint 9:** Confluence discovery/mapping, page trees, storage/ADF conversion, versions,
  comments, attachments, labels → tags, placeholder merge, CLI/UI parity, reports, migration guides.

Closed phase evidence: `docs/retro/sprint-1.md` … `docs/retro/sprint-9.md` and
`docs/retro/m2-hardening.md`.

## Phase 6 — Hardening and release (remaining)

Goal: Japanese equal to English, all performance budgets met, pilot successful, v1.0 published.

### Sprint 10 — Japanese, design final, performance, hardening (weeks 17–18)

- [ ] **S10-01** i18n audit: no hard-coded UI strings; ICU plurals; catalog parity check in CI.
- [ ] **S10-02** Design tokens final; `/dev/ui` gallery complete in both themes and densities.
- [ ] **S10-03** Responsive + axe WCAG 2.2 AA pass on key pages; reduced-motion check.
- [ ] **S10-04** k6 tuning to the performance budgets (list/board/detail/search/move) with `EXPLAIN`
      checks.
- [ ] **S10-05** 50k-word editor and 100k-row list profiling; fix p95 regressions.
- [ ] **S10-06** Full Japanese E2E pass: search, editor/IME, email subjects, filenames.
- [ ] **S10-07** Japanese UI catalog reviewed and shipped (`ja` equal to `en`).
- [ ] **S10-08** User/admin docs content in `en` and `ja`.
- [ ] **S10-09** Backup/restore drill and migration rehearsal on a copy of the large seed.
- [ ] **S10-10** Final security baseline: authz on every procedure, CSRF/origin, CSP/referrer
      headers, file headers, rate limits, secret scan.
- [ ] **S10-11** `release-check` skill created; demo, retro, graph refresh.

**Exit (Gate M6):** performance budgets met on the large seed; axe clean and reduced motion
respected; restore drill passes; `ja` catalog complete; no "never cut" item outstanding.

### Sprint 11 — Pilot, hardening, release (weeks 19–20)

- [ ] **S11-01** Pilot with 2–3 teams (10–50 users): onboarding, feedback channel, issue triage.
- [ ] **S11-02** Pilot bug-fix buffer A.
- [ ] **S11-03** Pilot bug-fix buffer B.
- [ ] **S11-04** Install docs, multi-arch image (amd64/arm64), GHCR publish workflow.
- [ ] **S11-05** `release-please` changelog, SBOM and image scan, release checklist via
      `release-check`.
- [ ] **S11-06** Final backup/restore drill on the release image; upgrade rehearsal from v0 to v1.
- [ ] **S11-07** README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, issue/PR templates final.
- [ ] **S11-08** Cut-line decisions finalized; verify the "never cut" list and importer idempotency.
- [ ] **S11-09** v1.0 release, announcement, docs site deploy.
- [ ] **S11-10** Retrospective and v1.1 backlog (OIDC SSO, public REST API, opt-in AI, Yjs); the Jira
      importer is the v2 epic.

**Exit (Gate M7 = v1.0):** v1.0 image published to GHCR; docs site live; changelog and SBOM
published; backup/restore rehearsed on the release artifact; pilot severity-1 issues closed;
announcement sent.

**If Phase 6 slips:** cut email digest, then per-space templates, then shared saved filters — in that
order. Permissions, importer idempotency, backups, and security stay intact.

## Post-v1

### v1.1 candidates

Prioritize at the v1.0 retrospective. Full detail: `docs/future-features.md`.

| Candidate                  | Why it is a candidate                               |
| -------------------------- | --------------------------------------------------- |
| Email digest               | Instant coalescing exists; digest needs a scheduler |
| Per-space page templates   | Built-in templates ship in v1                       |
| Shared saved filters       | Personal filters ship in v1                         |
| Page diff view             | Restore ships in v1                                 |
| Markdown import            | Export ships in v1                                  |
| OIDC SSO                   | Removes local-account friction for larger teams     |
| Public REST API            | tRPC remains internal in v1                         |
| Yjs multiplayer editing    | v1 uses optimistic locking                          |
| Opt-in AI summaries/search | Must stay opt-in and self-host friendly             |

### v2 epic — Jira Cloud importer

Goal: import a real Jira Cloud project end to end, twice, with a trustworthy report, using the same
safety guarantees as the Confluence importer. Entry criteria: v1.0 released and stable; Confluence
importer and shared client in production; sanitized Jira fixtures committed; credential storage and
import tables already exercised.

| Phase                       | Tasks               | Outcome                                                                                       |
| --------------------------- | ------------------- | --------------------------------------------------------------------------------------------- |
| V2-J1 Discovery and mapping | S8-01               | Projects, statuses, users, estimate field, collision choices, dry run                         |
| V2-J2 Issues and content    | S8-02, S8-04        | Hierarchy, links, sprints, labels, ranks, ADF/wiki bodies, comments, attachments, key aliases |
| V2-J3 Product surface       | S8-05, S8-07        | Import UI steps, progress, report download, rate-limit/resume/cancel, secret-safe errors      |
| V2-J4 Proof                 | S8-06, S8-08, S8-09 | Double-run idempotency, 100k-issue fixture, security review, retro                            |

Task detail:

- [x] **S8-01** Discovery + project/status/user mapping + dry run. Target project/key and collision choices are config-driven.
- [x] **S8-02** Issue import: hierarchy, links, sprints, labels, ranks, priority/estimate fields.
- [x] **S8-04** Comments, attachments, `issue_key_aliases`, external links/URLs.
- [ ] **S8-05** CLI and admin config builder ship; step-through mapping UI is still outstanding.
- [x] **S8-06** Idempotency double-run test on fixtures; unmapped custom-field report.
- [x] **S8-07** Rate-limit/retry, secret-safe errors, cancellation, and idempotent resume reruns ship.
- [ ] **S8-08** Batch performance on the 100k-issue fixture; memory and progress checks are outstanding.
- [ ] **S8-09** Demo, retro, security review (gitleaks on fixtures), graph refresh.

The shared `adfToDoc` converter (`S8-03`) shipped in v1 Sprint 7 and is not repeated.

**Exit criteria:** a dry run with 1,000 Jira issues writes zero domain rows and lists every unmapped
field/type/link; a second run creates nothing and reports `updated`/`skipped` for everything; moved
keys redirect through `issue_key_aliases`; hierarchy, links, sprints, labels, comments, attachments,
and Japanese ADF content are covered by golden fixtures; no credential appears in config, payloads,
logs, fixtures, reports, or git; the 100k-issue fixture completes with bounded memory.

**Estimated effort:** 10.5 dev-days for Jira-only tasks, outside the v1 total.

Jira import shipped in Increments 14–15. The remaining unchecked tasks are the admin step-through
mapping UI, 100k-issue performance proof, and the final demo/security review.

### Later themes

| Theme      | Candidate work                                                  | Gate                 |
| ---------- | --------------------------------------------------------------- | -------------------- |
| Realtime   | Yjs multiplayer, durable SSE/websocket service, presence        | After Jira           |
| Platform   | OIDC SSO, public REST API/OpenAPI, webhooks                     | After Jira           |
| Knowledge  | Page diff, per-space templates, Markdown import                 | After Jira           |
| Operations | Virus scanning hook, image thumbnails, backup automation        | After pilot feedback |
| AI         | Opt-in summaries and semantic search, no default external calls | Separate privacy ADR |

### Post-v1 non-goals

- Jira Server/Data Center import (Cloud REST only).
- Full Jira custom-field, scheme, automation, or workflow post-function fidelity.
- Writing anything back to Atlassian.
- Real-time multiplayer before the Yjs ADR is accepted.
- Multi-tenant SaaS operation.

## Jira parity program

This is a separate workstream from the v1 hardening/release checklist. The detailed gap table and
slice order live in `docs/jira-parity/gap-analysis.md`.

- **Increment 1 — flow and UI foundation: complete.** Global create, issue continuity/project
  context, shared issue properties, summary counts, list row menus, board/backlog surfaces,
  navigation cleanup, timeline/date polish, and empty states.
- **Increment 2 — custom fields and issue types: complete for the product surface.** Schema,
  migration, core, routers, settings, create/detail fields, list columns, and text search are
  shipped. Remaining follow-ups: custom-field query filters, Jira import mapping, seed fixtures.
  Spec: `docs/jira-parity/increment-2-custom-fields-and-issue-types.md`.
- **Increment 3 — functional depth: complete.** Worklogs/time tracking, board swimlanes, sprint
  reports, saved-filter email subscriptions, and CSV export/import. Follow-ups: manual remaining
  estimate, epic swimlanes, CSV row-level error reports, custom-field query filters.
  Spec: `docs/jira-parity/increment-3-functional-depth.md`.
- **Increment 4 — collaboration and platform: complete.** Notification digests and one-click
  unsubscribe, cross-project dashboard, group-based project/space access grants, and a read-only
  public REST API with personal tokens. Follow-ups: write API/OpenAPI, webhooks, issue-level
  security, richer dashboards, and automation rules.
  Spec: `docs/jira-parity/increment-4-collaboration-and-platform.md`.
- **Increment 5 — creation automation: complete.** Project-admin rules that run on issue creation
  with issue-type/priority conditions and assign/priority/status/notify actions. Follow-ups:
  status-change/comment triggers, compound conditions, audit history, and webhook actions.
  Spec: `docs/jira-parity/increment-5-automation.md`.
- **Increment 6 — automation depth: complete.** Creation, status-change, and comment triggers;
  all/any compound conditions; label/component/sprint/status/custom-field conditions; preview; and
  an execution audit trail. Follow-ups: comment/webhook actions, scheduled triggers, nested groups.
  Spec: `docs/jira-parity/increment-6-automation-depth.md`.
- **Increment 7 — issue security and permissions: complete.** Viewer/editor permission matrix,
  issue security levels with visibility enforcement, access-review page, and per-project group
  grants. Follow-ups: custom roles, space schemes, default security schemes, field-level security.
  Spec: `docs/jira-parity/increment-7-issue-security-and-permissions.md`.
- **Increment 8 — write API and OpenAPI: complete.** Bearer-token issue create/update, comments,
  transitions, project metadata, stable error envelopes, rate-limit headers, and an OpenAPI 3.1
  document. Follow-ups: webhooks, idempotency keys, shared rate limiting, and attachments.
  Spec: `docs/jira-parity/increment-8-write-api-and-openapi.md`.
- **Increment 9 — webhooks: complete.** Signed, retried, logged project-event delivery with
  one-time secrets, secret rotation, automatic failure disabling, and a settings surface. This is
  the explicit outbound-network exception. Spec: `docs/jira-parity/increment-9-webhooks.md`.
- **Increment 10 — API hardening and attachments: complete.** Idempotency keys, DB-backed rate
  limiting, issue attachments, and bulk issue operations. Spec:
  `docs/jira-parity/increment-10-api-hardening-and-attachments.md`.
- **Increment 11 — dashboard gadgets: complete.** Persisted per-user assigned/recent/project/sprint
  widgets on `/dashboards`. Spec: `docs/jira-parity/increment-11-dashboard-gadgets.md`.
- **Increment 12 — agile and reporting depth: complete.** Epic swimlanes, saved per-user board views
  with column visibility, and created-versus-resolved reporting. Spec:
  `docs/jira-parity/increment-12-agile-and-reporting-depth.md`.
- **Increment 13 — query and filter depth: complete.** `field:key=value` custom-field filters,
  shared-filter subscriptions, and UTC hour/weekday delivery scheduling. Spec:
  `docs/jira-parity/increment-13-query-and-filter-depth.md`.
- **Increment 14 — Jira Cloud importer: complete for the CLI-first surface.** Discovery/dry run,
  status/type/user mapping, issues, hierarchy, sprints, labels/components/versions, comments, links,
  key aliases, attachments, and double-run idempotency. Follow-ups: admin mapping UI, custom fields,
  worklogs, resume/cancel, and 100k-issue performance proof.
  Spec: `docs/jira-parity/increment-14-jira-cloud-importer.md`.
- **Increment 15 — Jira import completion: complete.** Supported custom-field mapping, worklogs,
  run cancellation, resumable CLI reruns, and the admin Jira config builder.
  Spec: `docs/jira-parity/increment-15-jira-import-completion.md`.
- **Increment 16 — custom roles and access defaults: complete.** Custom project roles with extra
  permissions, space permission-scheme enforcement, and default issue security.
  Spec: `docs/jira-parity/increment-16-23-enterprise-and-polish.md`.
- **Increment 17 — audit log: complete.** Recorded security/admin events with an admin page and
  365-day retention. SSO/SCIM remain deferred.
- **Increment 18 — Jira import polish: complete.** Jira watchers import; per-field UI and 100k proof
  remain deferred.
- **Increment 19 — platform hardening: complete.** Scoped API tokens, webhook SSRF checks, delivery
  replay, attachment deletion. OAuth/SDK/virus scanning remain deferred.
- **Increment 20 — agile/release surfaces: complete.** Shared board views and the release hub.
  Roadmap/capacity remain deferred.
- **Increment 21 — time/reporting: complete.** Remaining estimate and the project time report.
- **Increment 22 — query depth: complete.** `ORDER BY` support on top of custom-field filters.
- **Increment 23 — CSV/notification polish: partial.** Row-level CSV errors ship; per-event digest
  schedules remain deferred.
- **Remaining:** enterprise SSO/SCIM, per-event digest schedules, per-field Jira mapping UI, issue
  history/remote links, 100k-issue proof, roadmap/capacity, and operations hardening. The consolidated
  list lives in `docs/deferred.md`.

## Contract documents

- Shipped behavior and acceptance notes: `docs/features.md`
- Known gaps and constraints: `docs/limitations.md`
- Explicitly deferred work: `docs/deferred.md`
- UI behavior, tokens, states, keyboard, EN/JA: `docs/ui-guide.md`
- Canonical token values: `packages/ui/src/tokens.css` and `/dev/ui`
- System design and package boundaries: `docs/architecture.md`
- Post-v1 feature backlog: `docs/future-features.md`

## Decision log

| Date       | Decision                                                                                                          | Owner               |
| ---------- | ----------------------------------------------------------------------------------------------------------------- | ------------------- |
| 2026-12-02 | Jira Cloud importer moved from v1 Sprint 8 to post-v1/v2; v1 keeps Confluence and the shared importer foundation. | Product/engineering |
