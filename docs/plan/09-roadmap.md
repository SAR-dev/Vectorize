# Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). For the stakeholder-level view, read [09a-phase-roadmap.md](09a-phase-roadmap.md) first. Behavior and ACs are in [06-feature-specifications.md](06-feature-specifications.md), importer details in [07-importers.md](07-importers.md), design rules in [08-design-system.md](08-design-system.md), tooling in [15-ai-tooling.md](15-ai-tooling.md).*

## 9.0 How to read this plan

- **Duration:** 10 v1 two-week sprints = 20 weeks, plus Week 0 (Part IX). The Jira importer is post-v1 (Part XII).
- **Capacity:** ~8 productive days per developer per sprint (10 working days minus ~20% for reviews, meetings, interruptions). **16 d per sprint**, 160 d for v1.
- **Estimates** are in dev-days (`d`). A task is ready only when its AC reference is unambiguous. Copy these IDs into GitHub Issues at first, then into the product itself once issues are usable (Sprint 2).
- **Owners:** Dev A and Dev B. "both" means pair for the estimate shown. Tasks are deliberately small enough to finish inside a sprint; if one is stuck at 70% for two days, raise it in the daily standup.
- **Every sprint ends with** a demo, a retro, a `security-review` pass (Part XI §15.4), a graphify `--update` (Part XI §15.2), and CI green. These are folded into the `Sxx-review` tasks below.
- **Cut line:** apply Part I §2.3 only on a phase gate (Part V-a), never task by task. Never cut the items in the "never cut" list.

---

## Sprint 1 — Foundation, auth, first project (weeks 1–2)

**Goal:** two devs can build together; CI enforces the rules; a person can sign in by magic link and create a project with a default workflow in under 30 seconds.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S1-01 | pnpm workspaces + Turborepo + base tsconfig + Biome + dependency-cruiser config | Dev B | 1.5 | Part I §3.3 |
| S1-02 | `packages/config` Zod env validation, Docker Compose dev/prod, `/api/healthz`, entrypoint migration lock | Dev B | 1.5 | Part I §4.2, §4.3 |
| S1-03 | Drizzle schema for identity, projects, workflow, issues + first forward-only migrations + seed | Dev A | 1.5 | Part I §5.1, §5.2, §5.6 |
| S1-04 | `core` skeleton: `AppError`, `can()` signature, transaction helper, UUIDv7, event-writing convention | Dev A | 1.0 | Part I §3.3, §4.1 |
| S1-05 | tRPC context + router scaffolds + Testcontainers authz-test harness (allowed/forbidden/not-found) | Dev B | 1.0 | Part I §3.5, §15.4 |
| S1-06 | Passwordless auth: tokens, codes, sessions, rate limits, invite, deactivation; unknown-email parity | Dev A | 2.0 | §6.1 AC |
| S1-07 | `/login` + `/login/verify` + profile sessions UI, Mailpit/DEV_LOG flow | Dev B | 1.5 | §6.1 AC |
| S1-08 | Project create dialog + default workflow/board in one transaction + basic access | Dev A | 1.5 | §6.2 AC (full test in S2-01) |
| S1-09 | Workflow templates (Simple/Dev/Bug triage) + transition engine + `resolved_at` | Dev B | 1.0 | §6.3 AC |
| S1-10 | i18n setup: next-intl, `en`/`ja` catalogs, locale field and profile selector | Dev A | 1.0 | Part I §3.2, §4.2 |
| S1-11 | App shell, sidebar, theme tokens scaffold, `/dev/ui` gallery skeleton | Dev B | 1.0 | §8.2, §8.4, §8a.2 |
| S1-12 | First graphify build on real `core`/`db` code; commit `GRAPH_REPORT.md` decision | Dev A | 0.5 | Part XI §15.2 |
| S1-13 | Demo, retro, security-review pass, graph `--update` | both | 0.5 | Part XI §15.7 |

**Planned 15.5 d / 16 d.** **Exit:** §6.1 AC pass (scanner-safe GET, 5-code lockout, cookie flags, Mailpit visibility); project created with defaults in ≤ 3 inputs; CI fails a PR that imports `next` into `core` or commits a fake secret.

---

## Sprint 2 — Issues, list, workflow editor, query language (weeks 3–4)

**Goal:** a project's issues can be created, filtered, edited inline, and transitioned; authorization is proven by a table-driven test.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S2-01 | Table-driven authz test: every role × action × resource × `default_role`, including 404-not-found | Dev A | 1.5 | §6.2 AC |
| S2-02 | Issues service: CRUD, number allocation, hierarchy rules, `issue_events`, optimistic locking | Dev A | 2.0 | §6.4 AC |
| S2-03 | List/table view: virtualized rows, columns, grouping, sorting, inline edit, keyset infinite scroll | Dev B | 2.5 | §6.6 AC |
| S2-04 | Workflow editor UI: status list + transition matrix + rules popover + delete-with-replacement | Dev B | 1.5 | §6.3 AC |
| S2-05 | Query parser (AST) + whitelist SQL builder + fuzz and injection tests | Dev A | 1.5 | §6.5 AC |
| S2-06 | Filter bar: chips ↔ raw text sync, autocomplete, personal saved filters | Dev B | 1.0 | §6.5 AC |
| S2-07 | Global create dialog `c`, quick-create rows, Enter/Cmd+Enter behavior, IME Enter guard | Dev A | 1.0 | §6.4, §6.7 AC |
| S2-08 | Issue detail side panel + properties inline edit + conflict banner preserving draft | Dev B | 1.0 | §6.4 AC |
| S2-09 | Issue links UI in detail panel + blocked-by display | Dev A | 1.0 | §6.4 |
| S2-10 | Labels + bulk actions (up to 200 issues) | Dev B | 1.0 | §6.4 |
| S2-11 | `design-system-review` skill created and applied to list/detail; i18n-check on new strings | Dev A | 0.5 | Part XI §15.4, §8a.6, §8a.10 |
| S2-12 | Demo, retro, security review, graph `--update` | both | 0.5 | Part XI §15.7 |

**Planned 15 d / 16 d.** **Exit:** 50 parallel creates yield consecutive numbers; concurrent edits yield `CONFLICT` with no lost update; hierarchy violations rejected in `core`; parser fuzz test green; list renders 100k seeded rows at 60 fps (S3-09 finalizes the profile).

---

## Sprint 3 — Board, backlog, sprints, ranks (weeks 5–6)

**Goal:** the full issue lifecycle in three views, with sprint planning and keyboard-accessible drag and drop.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S3-01 | Board view: columns, cards, scope toggle, swimlanes, dnd-kit drag with transition validation + rule dialog | Dev B | 2.0 | §6.6 AC |
| S3-02 | Board keyboard dnd + screen-reader announcements + SSE live invalidation (< 2 s) | Dev A | 1.5 | §6.6 AC |
| S3-03 | Backlog + sprint CRUD + start/complete + open-issue destination logic | Dev A | 2.0 | §6.6 AC |
| S3-04 | `sprint_daily_stats` snapshots + burndown (cut-line item 3) | Dev B | 1.0 | §6.6 |
| S3-05 | Rank service: `generateKeyBetween`, neighbor locking on races, `ranks:rebalance` CLI + property test | Dev A | 1.5 | Part I §5.5 |
| S3-06 | View state in URL + saved filters per view | Dev B | 1.0 | §6.5 |
| S3-07 | Soft delete, per-project trash, restore within 30 days | Dev A | 1.0 | §6.4 |
| S3-08 | Activity feed rendering from `issue_events` + Comments/Activity/All tabs | Dev B | 1.0 | §6.4, §6.9 |
| S3-09 | Large seed (`--scale large`) + k6 load test harness for 6.15 budgets | Dev A | 1.0 | Part I §6.15 |
| S3-10 | Demo, retro, security review, graph `--update` | both | 1.0 | Part XI §15.7 |

**Planned 13 d / 16 d.** This sprint deliberately carries slack: board dnd and sprint completion are common sources of defects. **Exit:** card dropped into a status with no transition visibly returns; completing a sprint moves open issues as chosen and `sprint_daily_stats` is consistent.

---

## Sprint 4 — Editor, comments, notifications, files (weeks 7–8)

**Goal:** one editor everywhere, with Japanese IME correctness, plus collaboration and attachments.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S4-01 | Tiptap schema: all §6.7 nodes/marks, `validateDoc`, `toPlainText`, license-checked extensions only | Dev A | 2.0 | §6.7 AC |
| S4-02 | Editor interactions: slash menu, bubble menu, drag handle, Markdown shortcuts, HTML paste cleanup | Dev B | 2.0 | §6.7 AC |
| S4-03 | `@`/`#`/`[[` triggers, `entity_links` in the same transaction, IME composition guard + Playwright IME test | Dev A | 1.5 | §6.7 AC |
| S4-04 | Autosave (2 s debounce/blur/navigation), `<RichContent>`, 50k-word performance test | Dev B | 1.0 | §6.7 AC |
| S4-05 | Comments on issues: edit/delete, resolved flags, unlimited author edit window | Dev A | 1.5 | §6.9 AC |
| S4-06 | Notification service + watchers + inbox + live bell via SSE | Dev B | 1.5 | §6.11 AC |
| S4-07 | Instant email coalescing (60 s) + react-email templates in `en`/`ja` | Dev A | 1.0 | §6.11 AC |
| S4-08 | Files: multipart upload, authenticated download, sniffing, headers, Japanese filenames | Dev B | 1.0 | §6.12 AC |
| S4-09 | `editor-extension` skill + license check in CI for every Tiptap extension | Dev A | 1.0 | Part XI §15.3, §15.4 |
| S4-10 | Design-system review in light/dark with Japanese text; axe on editor and comments | Dev B | 0.5 | §8.9, §8a.11, §8a.17 |
| S4-11 | Demo, retro, security review (file headers, mentions), graph `--update` | both | 0.5 | Part XI §15.7 |

**Planned 13.5 d / 16 d.** Slack covers the two hardest test areas: IME and paste fixtures. **Exit:** Enter during Japanese composition never submits or confirms a menu; Word/Docs/Confluence HTML pastes produce only schema nodes; notification rows are written in the same transaction as the triggering change.

---

## Sprint 5 — Spaces and pages (weeks 9–10)

**Goal:** the wiki half of the product — page tree, inline editing, versions, trash, templates, export.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S5-01 | Spaces CRUD, default roles, space home, permissions through `can()` | Dev A | 1.5 | §6.8 |
| S5-02 | Page tree UI: dnd reorder/re-parent, cycle prevention, move subtree across spaces in one transaction | Dev B | 2.0 | §6.8 AC |
| S5-03 | Page view/edit: inline title, autosave, reading-width toggle, outline/backlinks/comments rail | Dev A | 1.5 | §6.8 |
| S5-04 | Page versions: idle/leave/restore snapshots, history, read-only view, Restore; diff on cut line | Dev B | 1.5 | §6.8 AC |
| S5-05 | Trash and restore of descendants + permanent delete (Admin) | Dev A | 1.0 | §6.8 AC |
| S5-06 | 4 built-in templates + `is_template` flag (per-space templates on cut line) | Dev B | 1.0 | §6.8 |
| S5-07 | Page comments and right-rail threads; page-edit digest wiring (digest only) | Dev A | 1.0 | §6.8, §6.11 |
| S5-08 | Export: Markdown single page, space zip with attachments, PDF print stylesheet | Dev B | 1.0 | §6.8 AC |
| S5-09 | Demo, retro, security review, graph `--update` | both | 1.0 | Part XI §15.7 |

**Planned 11.5 d / 16 d.** Deliberate slack: conflict handling (banner with Review/Overwrite) and the version snapshot fake-timer test share S5-03/S5-04. **Exit:** reparent under own descendant rejected; restoring a parent restores descendants with order; two sessions produce `CONFLICT` with no lost content; snapshots ≤ 1 per idle period.

---

## Sprint 6 — Search, palette, preferences (weeks 11–12)

**Goal:** English + Japanese full-text search that respects permissions, plus the global palette.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S6-01 | `tokenizeForSearch`: NFKC, CJK bigrams, identifier rules + fast-check properties + Japanese migration test | Dev A | 2.0 | §6.10, Part I §5.6 |
| S6-02 | Search SQL builder: weighted vector, ranking, permission join, snippets, no count leakage | Dev B | 1.5 | §6.10 AC |
| S6-03 | Query-side CJK phrase (`<->`) matching, Latin prefix, one-character hint in UI | Dev A | 1.5 | §6.10 |
| S6-04 | Command palette `⌘K` (debounce, recent items, key jump) + `/search` filters and pagination | Dev B | 1.0 | §6.10 |
| S6-05 | `search:reindex` CLI idempotency + large-seed p95 profiling | Dev A | 1.0 | §6.10 AC |
| S6-06 | Japanese + English fixture suite (ADR-002 cases) + `cjk-qa` subagent | Dev B | 1.0 | §6.10 AC, Part XI §15.4 |
| S6-07 | Attachment panel and editor file/image block polish; orphan cleanup job | Dev A | 1.0 | §6.12 |
| S6-08 | Notification preference UI (per event, in-app/email modes) + locale-following emails | Dev B | 1.0 | §6.11 |
| S6-09 | Search result a11y and keyboard navigation; saved-filter sharing decision (cut line 6) | Dev A | 1.0 | §6.5, §6.10 |
| S6-10 | Demo, retro, authz review of search, graph `--update` | both | 1.0 | Part XI §15.7 |

**Planned 12 d / 16 d.** Search correctness is worth the slack: a false-positive search or a leaked result is expensive to fix after data arrives. **Exit:** `設計`, `設計書`, `システム設計`, `ｼｽﾃﾑ`, `システム` find the Japanese fixture; `設書` does not; `running` does not match `run`; restricted items never appear in results, counts, or palette; p95 < 400 ms on the large seed.

---

## Sprint 7 — Timeline/Gantt + importer foundation (weeks 13–14)

**Goal:** advanced planning view shipped; importer client, fixtures, and idempotency harness ready for the Confluence migration sprint.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S7-01 | Issue-link detail panel UI, blocked indicator on cards and Gantt | Dev B | 1.5 | §6.4, §6.6 |
| S7-02 | `layoutGantt(issues, links, zoom, range)` pure layout functions + epic span derivation | Dev A | 2.0 | §6.6 |
| S7-03 | `layoutGantt` snapshot/determinism/property tests incl. `date` time-zone edges | Dev A | 1.0 | §6.6 AC |
| S7-04 | Gantt SVG view: zoom, today line, weekend shading, synced left pane, unscheduled list, 500 bars | Dev B | 2.0 | §6.6 |
| S7-05 | Gantt drag/resize, drag-from-unscheduled, dependency arrows + conflict warnings; drag-to-link on cut line | Dev A | 1.5 | §6.6 AC |
| S8-03 | Shared `adfToDoc` converter + wiki-markup fallback + Japanese ADF fixtures; used by Confluence and the future Jira importer | Dev A | 1.5 | Part III §7.4 |
| S7-06 | Atlassian HTTP client: auth, pagination, backoff, cancellation, bounded concurrency | Dev B | 1.5 | Part III §7.2 |
| S7-07 | `importer-fixture` skill + sanitized Confluence fixtures (incl. Japanese + awkward edges); Jira fixtures post-v1 | Dev A | 1.0 | Part XI §15.4, Part III §7.0 |
| S7-08 | `import_runs` / `import_items` / `import_secrets`, CLI commands, SSE progress | Dev B | 1.0 | Part I §5.4, §5.6, Part III §7.8 |
| S7-09 | `importer-idempotency` skill + double-run harness (never cut) | Dev A | 1.0 | Part XI §15.4 |
| S7-10 | Demo, retro, security review of credential handling, graph `--update` | both | 1.0 | Part XI §15.7 |

**Planned 15 d / 16 d.** **Exit:** `layoutGantt` deterministic with identical snapshots; Gantt drag updates dates and refuses `due < start`; a Confluence dry-run harness imports a fixture twice with zero domain writes and no duplicates. **Scope note:** Sprint 8 (Jira) is post-v1; v1 proceeds to Sprint 9.

---

## Sprint 9 — Confluence Cloud importer (weeks 15–16)

**Goal:** import spaces, page trees, bodies, versions, comments and attachments; resolve links to targets that exist locally. Jira references remain warnings until the post-v1 importer.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S9-01 | Discovery + space mapping + page-tree order and orphan handling | Dev B | 2.0 | Part III §7.3.2 |
| S9-02 | `storageToDoc` (allow-list sanitizer) + ADF pages + macro placeholders + Japanese fixtures | Dev A | 2.0 | Part III §7.4 |
| S9-03 | Page version-history import (cap 50) with latest-only cut-line fallback | Dev B | 1.5 | Part III §7.3.2 |
| S9-04 | Page comments, attachments, tags, internal links, `entity_links` | Dev A | 1.5 | Part III §7.3.2 |
| S9-05 | Placeholder users + Merge placeholder UI, FK rewrite, rollback test | Dev B | 1.0 | Part III §7.5 |
| S9-06 | Import UI integration + local-target link resolution + report; Jira targets become warnings | Dev A | 1.0 | Part III §7.1, §7.9 |
| S9-07 | Idempotency double-run + large-space performance | Dev B | 1.0 | Part III §7.6, §7.10 |
| S9-08 | Confluence migration guide in `en`/`ja` (docs site) + what-is-not-imported page | Dev A | 1.0 | Part III §7.0 |
| S9-09 | Demo, retro, security review, graph `--update` | both | 1.0 | Part XI §15.7 |

**Planned 12 d / 16 d.** **Exit:** page ranks identical on rerun with unchanged source order; macros render as named placeholders and are listed; restrictions counted and reported; CLI and UI imports produce equivalent databases.

---

## Sprint 10 — Japanese, design final, performance, hardening (weeks 17–18)

**Goal:** the product is complete and fast, with Japanese equal to English and the security baseline closed.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S10-01 | i18n audit: no hard-coded UI strings; ICU plurals; catalog parity check in CI | Dev B | 1.5 | Part I §6.14, Part XI §15.4 |
| S10-02 | Design tokens final + `/dev/ui` gallery complete in both themes and densities | Dev A | 1.5 | §8.2, §8.10, §8.11 |
| S10-03 | Responsive + axe WCAG 2.2 AA pass on key pages; reduced-motion check | Dev B | 1.5 | §8.9, §8a.18, §8a.19, Part I §6.15 |
| S10-04 | k6 tuning to 6.15 budgets (list/board/detail/search/move) with `EXPLAIN` checks | Dev A | 1.5 | Part I §6.15, Part XI §15.3 |
| S10-05 | 50k-word editor + 100k-list profiling; fix p95 regressions | Dev B | 1.0 | §6.6, §6.7 AC |
| S10-06 | Full Japanese E2E pass via `cjk-qa`: search, editor/IME, email subjects, filenames | Dev A | 1.0 | §6.7, §6.10–§6.12 |
| S10-07 | Japanese UI catalog reviewed and shipped (`ja` equal to `en`) | Dev B | 1.0 | Part I §4.2, §6.14 |
| S10-08 | User/admin docs content in `en` and `ja`; ADRs in docs site | Dev A | 1.0 | Part I §3.3, Part XI §15.3 |
| S10-09 | Backup/restore drill + migration rehearsal on a copy of the large seed | Dev B | 1.0 | Part I §4.4, §6.15 |
| S10-10 | Final security baseline: authz on every procedure, CSRF/origin, CSP/referrer headers, file headers, rate limits, secret scan | both | 1.0 | Part I §6.15, Part VI §10.6, Part XI §15.4 |
| S10-11 | `release-check` skill created; demo, retro, graph `--update` | both | 0.5 | Part XI §15.4 |

**Planned 12.5 d / 16 d.** **Exit:** all 6.15 budgets met at the large seed; axe clean; restore drill passes; `ja` catalog complete; no "never cut" item outstanding.

---

## Sprint 11 — Pilot, hardening, release (weeks 19–20)

**Goal:** real teams use it, bugs are fixed, v1.0 is published.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S11-01 | Pilot with 2–3 teams (10–50 users): onboarding sessions, feedback channel, issue triage | both | 1.5 | Part VI §10.7 |
| S11-02 | Pilot bug-fix buffer A (prioritized from S11-01) | Dev A | 1.5 | Part VI §10.6 |
| S11-03 | Pilot bug-fix buffer B (prioritized from S11-01) | Dev B | 1.5 | Part VI §10.6 |
| S11-04 | Install docs + multi-arch image (amd64/arm64) + GHCR publish workflow | Dev A | 1.0 | Part I §4.3, Part VII §11.4 |
| S11-05 | `release-please` changelog, SBOM + image scan, release checklist via `release-check` | Dev B | 1.0 | Part VII §11.5, Part XI §15.3 |
| S11-06 | Final backup/restore drill on the release image; upgrade rehearsal from v0 to v1 | Dev A | 1.0 | Part I §6.15 |
| S11-07 | README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, issue/PR templates final | Dev B | 1.0 | Part VII §11.2 |
| S11-08 | Cut-line decisions finalized; verify "never cut" list and importer idempotency once more | both | 1.0 | Part I §2.3 |
| S11-09 | v1.0 release + announcement + docs site deploy | both | 0.5 | Part VII §11.6 |
| S11-10 | Retrospective + v1.1 backlog (OIDC SSO, public REST API, opt-in AI, Yjs); Jira importer is the v2 epic | both | 1.0 | Part I §2.2, Part XI §15.10 |

**Planned 11 d / 16 d.** A deliberately light sprint: pilot bugs are unknown work, and the release must not be rushed. **Exit:** v1.0 image published, docs live, backup/restore rehearsed on the release artifact, announcement sent.

---

## Post-v1 — Jira Cloud importer (formerly Sprint 8)

**Status:** post-v1/v2 (Part XII). This block keeps the original `S8-*` IDs for traceability and is not part of the v1 calendar. The shared `adfToDoc` converter (`S8-03`) was moved to v1 Sprint 7.

| ID | Task | Owner | Est. | Ref / AC |
|---|---|---|---|---|
| S8-01 | Discovery + project/status/user mapping + dry run + collision choices | Dev A | 2.0 | Part III §7.1, §7.3.1 |
| S8-02 | Issue import: hierarchy, links, sprints, labels, ranks, priority/estimate fields | Dev B | 2.0 | Part III §7.3.1 |
| S8-04 | Comments + attachments + `issue_key_aliases` + external links/URLs | Dev B | 1.5 | Part III §7.3.1, §7.4 |
| S8-05 | Import UI steps 1–4 with progress + report download (CSV/JSON) | Dev A | 1.0 | Part III §7.9 |
| S8-06 | Idempotency double-run test on fixtures; unmapped macros/fields report | Dev B | 1.0 | Part III §7.6, §7.10 |
| S8-07 | Rate-limit/resume/cancel paths + error UX; no secrets in config/payloads/logs | Dev A | 1.0 | Part III §7.2, §7.7 |
| S8-08 | Batch performance on 100k-issue fixture; memory and progress checks | Dev B | 1.0 | Part III §7.8 |
| S8-09 | Demo, retro, security review (gitleaks on fixtures), graph `--update` | both | 1.0 | Part XI §15.7 |

**Planned 10.5 d (post-v1, no v1 buffer).** **Exit:** second run creates nothing (never cut); moved-key alias redirects; unmapped macros/fields listed; no secret in logs, DB config, job payload, git, or report.

---

## 9.12 Estimate summary

| Sprint | Theme | Planned (d) | Buffer (d) |
|---|---|---|---|
| 1 | Foundation, auth, first project | 15.5 | 0.5 |
| 2 | Issues, list, workflow, query language | 15.0 | 1.0 |
| 3 | Board, backlog, sprints, ranks | 13.0 | 3.0 |
| 4 | Editor, comments, notifications, files | 13.5 | 2.5 |
| 5 | Spaces and pages | 11.5 | 4.5 |
| 6 | Search, palette, preferences | 12.0 | 4.0 |
| 7 | Gantt + importer foundation (incl. shared ADF converter) | 15.0 | 1.0 |
| 9 | Confluence importer | 12.0 | 4.0 |
| 10 | Japanese, design, performance, hardening | 12.5 | 3.5 |
| 11 | Pilot and release | 11.0 | 5.0 |
| **Total v1** | | **131.0** | **29.0** |

The 29.0 d of buffer (~18% of v1 capacity) is intentional: it absorbs the Confluence importer's real-world surprises, pilot bugs, and the cut-line decisions. The post-v1 Jira epic is estimated separately at 10.5 d. If two consecutive sprints use more than half their buffer, invoke the phase-gate review in [09a-phase-roadmap.md](09a-phase-roadmap.md) rather than adding scope.

## 9.13 Coverage check (task → spec)

| Spec section | Tasks |
|---|---|
| §6.1 Authentication | S1-06, S1-07 |
| §6.2 Projects and access | S1-08, S2-01 |
| §6.3 Workflow | S1-09, S2-04 |
| §6.4 Issues | S2-02, S2-07–S2-10, S3-07, S3-08, S7-01 |
| §6.5 Query language | S2-05, S2-06, S3-06 |
| §6.6 Views | S2-03, S3-01–S3-05, S7-02–S7-05 |
| §6.7 Editor | S4-01–S4-04, S2-07 |
| §6.8 Spaces and pages | S5-01–S5-08 |
| §6.9 Comments | S4-05, S3-08, S5-07 |
| §6.10 Search | S6-01–S6-06, S6-09 |
| §6.11 Notifications | S4-06, S4-07, S5-07, S6-08 |
| §6.12 Files | S4-08, S6-07 |
| §6.14 Profile | S1-10, S6-08 |
| §6.15 Non-functional | S3-09, S10-03–S10-10 |
| §7 Importers | v1: S7-06–S7-09, S8-03, S9-01–S9-08; post-v1 Jira: S8-01, S8-02, S8-04–S8-09 |
| §8 Design system, §8-a page layouts | S1-11, S2-11, S4-10, S10-02, S10-03 |
| §10 Ways of working | S2-11, all `Sxx-review` tasks |
| §11 Open source | S1-01, S1-02, S11-04–S11-07 |
| §15 AI tooling | T0-01…T0-07 (Part IX), S1-12, S2-11, S4-09, S7-07, S7-09, S10-11, S11-05 |
