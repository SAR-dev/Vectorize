# Project Plan — Part V-a: Phase-by-Phase Roadmap

*Back to [Part V](09-roadmap.md) for the task-level plan; index in [README.md](README.md). This is the stakeholder view: seven phases, milestone dates, exit criteria, and go/no-go gates. If a gate fails, apply the cut line from Part I §2.3 — never the "never cut" list.*

## Overview

| Phase | Name | Sprints | Weeks | Calendar | Outcome |
|---|---|---|---|---|---|
| 0 | Setup and foundations | Week 0 | 1 | W0 | Two devs can build; CI enforces the rules; agents share one context |
| 1 | Core platform and auth | 1 | 2 | W1–W2 | Sign in, create a project, create an issue |
| 2 | Issue tracking | 2–3 | 4 | W3–W6 | Three of the four views — list, board, backlog (Timeline arrives in Phase 4); query language; sprints |
| 3 | Knowledge and collaboration | 4–5 | 4 | W7–W10 | One editor, comments, notifications, files, spaces and pages |
| 4 | Discovery and migration prep | 6–7 | 4 | W11–W14 | CJK search, palette, Gantt, shared importer client, Confluence fixtures + idempotency harness |
| 5 | Confluence migration | 9 | 2 | W15–W16 | Confluence Cloud importer shipped and proven idempotent; Jira is post-v1 |
| 6 | Hardening and release | 10–11 | 4 | W17–W20 | Japanese complete, budgets met, pilot done, v1.0 published |

Total: **20 weeks plus Week 0**, ~131 planned dev-days and 29 days of buffer (Part V §9.12). The Jira Cloud importer is post-v1 (Part XII).

```mermaid
flowchart LR
  P0[Phase 0<br/>Setup] --> G0{{Gate M0}}
  G0 --> P1[Phase 1<br/>Core + auth]
  P1 --> G1{{Gate M1}}
  G1 --> P2[Phase 2<br/>Issue tracking]
  P2 --> G2{{Gate M2}}
  G2 --> P3[Phase 3<br/>Wiki + collaboration]
  P3 --> G3{{Gate M3}}
  G3 --> P4[Phase 4<br/>Search + Gantt + prep]
  P4 --> G4{{Gate M4}}
  G4 --> P5[Phase 5<br/>Confluence migration]
  P5 --> G5{{Gate M5}}
  G5 --> P6[Phase 6<br/>Hardening + release]
  P6 --> G6{{Gate M7: v1.0}}
```

Phases are sequential in intent but overlap at the edges: the importer client starts in Phase 4 while Gantt finishes, and hardening tasks begin in Phase 5 docs. Never overlap *review* work: each phase gate is a clean decision point.

---

## Phase 0 — Setup and foundations (Week 0)

**Goal:** the team can build, CI enforces the architecture, the assistant rules are in files, and the product name is chosen.

**Scope:** tasks T0-01…T0-07 and W0-01…W0-08 (Part IX).

**Deliverables:** monorepo skeleton, `AGENTS.md`/`CLAUDE.md`, CI baseline, graphify report, skills, hooks, Renovate, migration hooks, fast-check setup, accounts, calendar, pilot invitations.

**Exit criteria (Gate M0):**
- [ ] `pnpm install && pnpm dev` works from a clean machine in under 10 minutes (Part I §4.3).
- [ ] A PR importing `next` into `core` fails CI; a fake secret is caught; a bad commit message is rejected locally.
- [ ] A fresh agent session can run install, test, lint without extra instructions (T0-01).
- [ ] Product name chosen; scope `@app/*` replaced everywhere; ADR-001 and ADR-002 drafted.

**If it slips:** drop optional tooling (knip, Stryker, Trivy/Syft, docs site) to post-v1; keep dependency-cruiser, gitleaks, squawk, license check, fast-check, and the skills needed in Sprint 1.

---

## Phase 1 — Core platform and auth (Sprint 1, W1–W2)

**Goal:** a person receives a magic link, signs in, creates a project, and creates an issue in under 30 seconds.

**Scope:** S1-01…S1-13.

**Deliverables:** config + Compose + healthz; identity/workflow/issue schema and migrations; `core` with `AppError`/`can()`/transactions; tRPC + Testcontainers harness; passwordless auth; project create; workflow templates; i18n setup; app shell + `/dev/ui` using Parts IV/IV-a; first graph.

**Exit criteria (Gate M1):**
- [ ] §6.1 AC all pass, including scanner-safe GET, 5-code lockout, cookie flags, unknown-email parity within 50 ms.
- [ ] New project with defaults takes ≤ 3 inputs; default workflow and board exist in the same transaction.
- [ ] App shell, sign-in, home, and project screens match the approved layouts in Part IV-a (8a.2–8a.5).
- [ ] `en` and `ja` catalogs load; profile language selector works.
- [ ] CI green; first `GRAPH_REPORT.md` committed.

**Risk hotspot:** auth tokens and sessions are security-critical; Dev A writes them, Dev B reviews line by line (Part I §15.1 rule 3).

---

## Phase 2 — Issue tracking (Sprints 2–3, W3–W6)

**Goal:** the issue lifecycle is complete in list, board, and backlog, with per-project workflows and a strict query language.

**Scope:** S2-01…S2-12, S3-01…S3-10.

**Deliverables:** issues service, list/table, workflow editor, query parser + filter bar, create dialog and quick-create, detail panel, links, labels, bulk actions, board with accessible dnd, sprints/backlog/burndown, rank service, trash, activity feed, large seed + k6.

**Exit criteria (Gate M2):**
- [ ] All §6.2–§6.6 AC pass, especially: 50 parallel creates get consecutive numbers; concurrent edit yields `CONFLICT`; hierarchy violations rejected in `core`; parser never throws an untyped error or emits unwhitelisted SQL.
- [ ] Card dropped into a status with no transition visibly returns; sprint completion moves open issues as chosen and `sprint_daily_stats` is consistent.
- [ ] A table-driven authz test covers every role × action × resource × `default_role` (S2-01).
- [ ] 100k seeded list scrolls at 60 fps in the profile run.

**If it slips (first cut-line use):** drop burndown (item 3) before cutting anything from issues, board, or permissions.

---

## Phase 3 — Knowledge and collaboration (Sprints 4–5, W7–W10)

**Goal:** the wiki is equal to the tracker, and collaboration works in both English and Japanese.

**Scope:** S4-01…S4-11, S5-01…S5-09.

**Deliverables:** Tiptap schema + all nodes/marks, editor interactions, `@`/`#`/`[[`, autosave, read-only rendering, comments, notifications + instant email, files, spaces, page tree, page versions, trash, templates, export, digest.

**Exit criteria (Gate M3):**
- [ ] §6.7–§6.9, §6.11–§6.12 AC pass: IME Enter guard in Playwright, HTML paste golden tests, 50k-word latency < 50 ms p95, comment mention without access notifies nobody, `.html` never renders inline, Japanese filenames correct.
- [ ] Reparent under own descendant rejected; restore of a parent restores descendants; page conflict banner appears with no lost content; ≤ 1 version snapshot per idle period.
- [ ] Notification rows written in the same transaction as the trigger; 10 changes in a minute → 1 email.
- [ ] Design tokens + gallery reviewed in light/dark with Japanese samples.

**Risk hotspot:** IME and paste fixtures. Both are test-first tasks (S4-02, S4-03); do not compress them.

---

## Phase 4 — Discovery and migration prep (Sprints 6–7, W11–W14)

**Goal:** users can find anything in English or Japanese, plan visually, and the migration machinery is proven on fixtures before real data arrives.

**Scope:** S6-01…S6-10, S7-01…S7-10.

**Deliverables:** `tokenizeForSearch` + properties, CJK-aware search SQL + snippets + palette, notification preferences, attachment polish, Gantt (layout, SVG, drag, dependency arrows), Atlassian client, sanitized Confluence fixtures, import runs/secrets/SSE, shared ADF converter, idempotency harness. Jira fixtures and the Jira importer are post-v1.

**Exit criteria (Gate M4):**
- [ ] §6.10 AC pass: `設計`, `設計書`, `システム設計`, `ｼｽﾃﾑ`, `システム` find the fixture; `設書` does not; `running` ≠ `run`; p95 < 400 ms on large seed; `search:reindex` idempotent; no restricted item in results/counts/palette.
- [ ] `layoutGantt` deterministic; drag updates dates and refuses `due < start`.
- [ ] Sanitized fixtures committed; `importer-fixture` and `importer-idempotency` skills used at least once; dry run twice creates zero domain rows.
- [ ] No credential appears in config, payloads, logs, fixtures, or git (explicit tests + gitleaks).

**If it slips:** cut Gantt drag-to-create dependencies (item 2) and page diff (item 7) *before* touching search or the importer harness.

---

## Phase 5 — Confluence migration (Sprint 9, W15–W16)

**Goal:** a real Confluence Cloud workspace can move in, be reviewed, and be re-run safely. The Jira
Cloud importer is the first post-v1/v2 epic ([Part XII](16-post-v1.md)).

**Scope:** S9-01…S9-09, plus the shared ADF converter (S8-03) delivered with S7.

**Deliverables:** Confluence importer (tree, storage/ADF, versions, comments, macros), import UI + CLI
parity, placeholder merge, local-target link resolution, Confluence migration guide `en`/`ja`.
Jira mappings remain in Part III as the post-v1 contract.

**Exit criteria (Gate M5 — the hardest v1 gate):**
- [ ] §7.10 v1 and shared AC pass, including **idempotency (never cut)**: second run creates nothing, reports `updated`/`skipped` for everything.
- [ ] Cancelling mid-run leaves a consistent DB, deletes `import_secrets`, and can be resumed.
- [ ] CLI and UI imports of the same Confluence fixture are equivalent; report lists every unmapped macro/restriction.
- [ ] Page ranks identical on rerun; version-history choice (all 50 vs latest only) is visible in UI + docs.
- [ ] A security review of credential handling is signed off (human, line by line).

**If it slips:** cut Confluence version-history import first (item 1) and Markdown import (item 8). **Never** cut importer idempotency to save time. Jira is already out of v1, not a cut lever.

---

## Phase 6 — Hardening and release (Sprints 10–11, W17–W20)

**Goal:** Japanese equal to English, all budgets met, pilot successful, v1.0 published.

**Scope:** S10-01…S10-11, S11-01…S11-10.

**Deliverables:** i18n audit + Japanese catalog, final design tokens + gallery, axe/responsive, k6 tuning, full Japanese E2E, docs `en`/`ja`, backup/restore drills, final security baseline, pilot, bug-fix buffers, multi-arch image, GHCR, changelog/SBOM, announcement, v1.1 backlog.

**Exit criteria (Gate M7 = v1.0):**
- [ ] All 6.15 budgets met on the large seed; axe clean; reduced motion respected.
- [ ] `ja` catalog complete; Japanese search/editor/email/filenames pass E2E.
- [ ] Restore rehearsed on the release image; migrations rehearsed on a copy of the large seed.
- [ ] Pilot feedback triaged; no open severity-1 bug; "never cut" list verified.
- [ ] Multi-arch image published to GHCR; docs site live; changelog and SBOM published.

**If it slips:** cut email digest (item 4), per-space templates (item 5), shared saved filters (item 6) — in that order. Shipping later with permissions, importer idempotency, backups and security intact is better than shipping early without them.

---

## Milestones

| ID | End of | Milestone | Audience |
|---|---|---|---|
| M0 | Week 0 | Repo, CI, rules, tooling and name ready | Team |
| M1 | Sprint 1 (W2) | First sign-in + project + issue | Team |
| M2 | Sprint 3 (W6) | Issue tracking usable end to end | Team + friendly reviewer |
| M3 | Sprint 5 (W10) | Wiki and collaboration complete | Team + friendly reviewer |
| M4 | Sprint 7 (W14) | Search and migration harness proven | Team |
| M5 | Sprint 9 (W16) | Confluence importer working on real data | Pilot candidates |
| M6 | Sprint 10 (W18) | Feature-complete, hardened, Japanese complete | Pilot |
| M7 | Sprint 11 (W20) | **v1.0 released** | Public |

## Gate rules

1. A gate is a 30-minute meeting on the Friday of the closing sprint: demo the exit criteria, decide **go / go-with-cuts / no-go**.
2. **go-with-cuts** means invoking the next item on Part I §2.3 cut line and re-planning only the remaining work; it never means deferring a "never cut" item.
3. **no-go** means one more sprint on the same phase and a sliding release date, announced early rather than late.
4. Every gate writes a one-paragraph decision into the decision log ([Part X](14-appendices.md)) with the date, the cut items, and who decided.
5. Gates are the only place scope changes. Inside a sprint, a new idea goes to the backlog, not into the sprint.
