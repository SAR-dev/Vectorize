# Roadmap (checklist) — remaining work (v1)

This file is a **working checklist** of remaining planned work for v1, grouped by sprint. Source of truth for details (owners, estimates, refs, ACs, exit criteria): [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md) (v3.2). See also [`docs/plan/README.md`](docs/plan/README.md), [`docs/plan/09a-phase-roadmap.md`](docs/plan/09a-phase-roadmap.md), and [`docs/plan/16-post-v1.md`](docs/plan/16-post-v1.md) for post-v1 (Jira epic).

> **Status note:** Sprints 1–7 and 9 are closed; this checklist tracks the remaining work for
> **Sprints 10–11** (S8 Jira moved to post-v1). Use `docs/features.md` / `docs/limitations.md` for
> current implementation and partial gaps alongside this checklist.

---

## Sprint 7 — Gantt + importer foundation (incl. shared ADF converter) (weeks 13–14)

Planned **15.0 d** / buffer **1.0 d**. See [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md) §Sprint 7.

- [x] **S7-01** (Dev B, 1.5d, §6.4/§6.6): Issue-link detail panel UI and blocked indicator shown on list/board/backlog/timeline when an issue is a blocked target (via `issues.timelineLinks`).
- [x] **S7-02** (Dev A, 2.0d, §6.6): `layoutGantt(issues, links, zoom, range)` in `packages/core/src/gantt.ts` with deterministic ordering, epic span derivation, dependency arrows, and window padding.
- [x] **S7-03** (Dev A, 1.0d, §6.6 AC): `packages/core/src/gantt.test.ts` covers reference snapshot, determinism, fast-check property invariants, and UTC date parsing/round-trips (time-zone edges).
- [x] **S7-04** (Dev B, 2.0d, §6.6): Timeline view has zoom, today line, weekend shading, synced left pane, and unscheduled group (`timeline-page.tsx`); large lists now use row windowing with overscan and uniform spacers. **Gap:** benchmark the 500-bar target on the large seed.
- [x] **S7-05** (Dev A, 1.5d, §6.6 AC): Gantt drag/resize, drag-from-unscheduled/create, dependency arrows, and conflict warnings shipped; **drag-to-link remains cut-line (not planned for v1)**.
- [x] **S8-03 (moved to v1 Sprint 7)** (Dev A, 1.5d, Part III §7.4): Shared `adfToDoc`/storage conversion path in place; added `wikiToMarkdown` prepass (`packages/editor`) + tests; used by Confluence import/content pipeline.
- [x] **S7-06** (Dev B, 1.5d, Part III §7.2): `AtlassianClient` with Basic auth, pagination, retry/backoff with `Retry-After`, timeout, cancellation, same-origin guard, and `mapWithConcurrency` preserving order.
- [x] **S7-07** (Dev A, 1.0d, Part XI §15.4, Part III §7.0): `importer-fixture` and `importer-idempotency` skills in both skill trees; sanitized Confluence fixtures with Japanese text, macros, attachments, comments, and versions.
- [x] **S7-08** (Dev B, 1.0d, Part I §5.4/§5.6, Part III §7.8): `import_runs` / `import_items` / `import_secrets`, worker `import:confluence` CLI, and admin-only SSE progress via `/api/events`.
- [x] **S7-09** (Dev A, 1.0d, Part XI §15.4): Double-run harness asserts deterministic dry runs, zero domain writes, no duplicate items/secrets; commit rerun test asserts idempotency and stable ranks.
- [x] **S7-10** (both, 1.0d, Part XI §15.7): Sprint 7 retro with evidence and credential-handling security notes; graph refreshed at Sprint 9 close.

**Sprint 7 exit (from roadmap):** `layoutGantt` deterministic with identical snapshots; Gantt drag updates dates and refuses `due < start` (enforced in core `issues.ts`); Confluence dry-run harness test asserts two fixture runs are deterministic with zero domain writes and no duplicate import artifacts. _(Scope note: Jira Sprint 8 is post-v1; v1 proceeds to Sprint 9.)_

---

## Sprint 9 — Confluence Cloud importer (weeks 15–16)

Planned **12.0 d** / buffer **4.0 d**. See [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md) §Sprint 9.

- [x] **S9-01** (Dev B, 2.0d, Part III §7.3.2): Discovery + space mapping + page-tree order and orphan handling; importer integration test now asserts shuffled tree traversal order, parent wiring, and orphan-to-root placement with a warning.
- [x] **S9-02** (Dev A, 2.0d, Part III §7.4): `storageToDoc` allow-list sanitizer + ADF pages + macro placeholders; unit tests cover Japanese ADF, malformed-ADF fallback, callout/toggle/code conversion, and unsupported macro names.
- [x] **S9-03** (Dev B, 1.5d, Part III §7.3.2): Page version-history import caps at the latest 50; integration test with 60 source versions asserts only 11–60 are stored.
- [x] **S9-04** (Dev A, 1.5d, Part III §7.3.2): Page comments, attachments, internal links, `entity_links`; Confluence labels imported to `pages.tags` (fixture + integration test). Tags UI/filtering not fully audited here.
- [x] **S9-05** (Dev B, 1.0d, Part III §7.5): Placeholder users + `/admin/users` merge UI (confirmation required), FK/entity-link rewrite with membership role folding, and an integration rollback test that fails the final delete and verifies every rewrite is undone.
- [x] **S9-06** (Dev A, 1.0d, Part III §7.1/§7.9): Admin import UI lists runs and downloads per-run CSV/JSON reports (`imports.report` tRPC, admin-only) including run metadata and `import_items`. **Gap:** local-target link resolution and Jira-target warnings are not audited here; Confluence links that cannot resolve locally still fall back to stored text/URL.
- [x] **S9-07** (Dev B, 1.0d, Part III §7.6/§7.10): Idempotency double-run covered in importer integration test (including assertion that Confluence page ranks are unchanged across rerun); large-space performance still open.
- [x] **S9-08** (Dev A, 1.0d, Part III §7.0): English migration guide, Japanese guide (`docs/ja/confluence-migration.md`), and a dedicated what-is-not-imported page, linked from the docs sidebar.
- [x] **S9-09** (both, 1.0d, Part XI §15.7): Demo, sprint 9 retro, security review, and graph update documented in `docs/retro/sprint-9.md`.

**Sprint 9 exit (from roadmap):** page ranks identical on rerun with unchanged source order (covered by importer integration test for Confluence fixture); macros render as named placeholders and are listed; restrictions counted and reported; CLI and UI imports produce equivalent databases.

---

## Sprint 10 — Japanese, design final, performance, hardening (weeks 17–18)

Planned **12.5 d** / buffer **3.5 d**. See [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md) §Sprint 10.

- [ ] **S10-01** (Dev B, 1.5d, Part I §6.14, Part XI §15.4): i18n audit: no hard-coded UI strings; ICU plurals; catalog parity check in CI.
- [ ] **S10-02** (Dev A, 1.5d, §8.2/§8.10/§8.11): Design tokens final + `/dev/ui` gallery complete in both themes and densities.
- [ ] **S10-03** (Dev B, 1.5d, §8.9/§8a.18/§8a.19, Part I §6.15): Responsive + axe WCAG 2.2 AA pass on key pages; reduced-motion check.
- [ ] **S10-04** (Dev A, 1.5d, Part I §6.15, Part XI §15.3): k6 tuning to 6.15 budgets (list/board/detail/search/move) with `EXPLAIN` checks.
- [ ] **S10-05** (Dev B, 1.0d, §6.6/§6.7 AC): 50k-word editor + 100k-list profiling; fix p95 regressions.
- [ ] **S10-06** (Dev A, 1.0d, §6.7/§6.10–§6.12): Full Japanese E2E pass via `cjk-qa`: search, editor/IME, email subjects, filenames.
- [ ] **S10-07** (Dev B, 1.0d, Part I §4.2/§6.14): Japanese UI catalog reviewed and shipped (`ja` equal to `en`).
- [ ] **S10-08** (Dev A, 1.0d, Part I §3.3, Part XI §15.3): User/admin docs content in `en` and `ja`; ADRs in docs site.
- [ ] **S10-09** (Dev B, 1.0d, Part I §4.4/§6.15): Backup/restore drill + migration rehearsal on a copy of the large seed.
- [ ] **S10-10** (both, 1.0d, Part I §6.15, Part VI §10.6, Part XI §15.4): Final security baseline: authz on every procedure, CSRF/origin, CSP/referrer headers, file headers, rate limits, secret scan.
- [ ] **S10-11** (both, 0.5d, Part XI §15.4): `release-check` skill created; demo, retro, graph `--update`.

**Sprint 10 exit (from roadmap):** all 6.15 budgets met at the large seed; axe clean; restore drill passes; `ja` catalog complete; no “never cut” item outstanding.

---

## Sprint 11 — Pilot, hardening, release (weeks 19–20)

Planned **11.0 d** / buffer **5.0 d**. See [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md) §Sprint 11.

- [ ] **S11-01** (both, 1.5d, Part VI §10.7): Pilot with 2–3 teams (10–50 users): onboarding sessions, feedback channel, issue triage.
- [ ] **S11-02** (Dev A, 1.5d, Part VI §10.6): Pilot bug-fix buffer A (prioritized from S11-01).
- [ ] **S11-03** (Dev B, 1.5d, Part VI §10.6): Pilot bug-fix buffer B (prioritized from S11-01).
- [ ] **S11-04** (Dev A, 1.0d, Part I §4.3, Part VII §11.4): Install docs + multi-arch image (amd64/arm64) + GHCR publish workflow.
- [ ] **S11-05** (Dev B, 1.0d, Part VII §11.5, Part XI §15.3): `release-please` changelog, SBOM + image scan, release checklist via `release-check`.
- [ ] **S11-06** (Dev A, 1.0d, Part I §6.15): Final backup/restore drill on the release image; upgrade rehearsal from v0 to v1.
- [ ] **S11-07** (Dev B, 1.0d, Part VII §11.2): README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, issue/PR templates final.
- [ ] **S11-08** (both, 1.0d, Part I §2.3): Cut-line decisions finalized; verify “never cut” list and importer idempotency once more.
- [ ] **S11-09** (both, 0.5d, Part VII §11.6): v1.0 release + announcement + docs site deploy.
- [ ] **S11-10** (both, 1.0d, Part I §2.2, Part XI §15.10): Retrospective + v1.1 backlog (OIDC SSO, public REST API, opt-in AI, Yjs); Jira importer is the v2 epic.

**Sprint 11 exit (from roadmap):** v1.0 image published, docs live, backup/restore rehearsed on the release artifact, announcement sent.

---

## Post-v1 (not in v1 calendar)

- **Jira Cloud importer (formerly Sprint 8):** see [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md) “Post-v1 — Jira Cloud importer…” and [`docs/plan/16-post-v1.md`](docs/plan/16-post-v1.md).
- Other deferred/cut-line items (examples): Timeline/Gantt beyond v1 scope decisions, daily digest/unsubscribe, per-space templates, inline comments, page diff, Markdown import, shared saved filters, S3 driver completion details as listed in `docs/limitations.md` — track against plan + limitations.

---

## Quick links

- Plan index: [`docs/plan/README.md`](docs/plan/README.md)
- Detailed roadmap (tasks + estimates): [`docs/plan/09-roadmap.md`](docs/plan/09-roadmap.md)
- Phase roadmap / gates: [`docs/plan/09a-phase-roadmap.md`](docs/plan/09a-phase-roadmap.md)
- Implemented feature inventory: [`docs/features.md`](docs/features.md)
- Known limitations: [`docs/limitations.md`](docs/limitations.md)
