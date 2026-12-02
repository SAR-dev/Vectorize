# Project Plan — Part X: Appendices (section 14)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). Appendices hold the decision records, the vocabulary, the decision log, and the open questions that must be resolved without changing scope.*

## Appendix A — ADRs

### A.1 ADR template

Create `docs/adr/NNN-short-title.md`:

```md
# NNN. Short title

- Date: YYYY-MM-DD
- Status: proposed | accepted | superseded by ADR-NNN
- Deciders: Dev A, Dev B
- Affected plan parts: e.g. Part I §3.2, Part III §7.4

## Context
What forces this decision? Constraints from the product summary, scope, or a gate.

## Decision
What we will do, stated in one paragraph.

## Consequences
Positive and negative. What becomes harder, what stays banned.

## Alternatives considered
Two or three, with the reason each was rejected.

## Plan changes
List the exact part/section edits made in the same PR.
```

Use the `adr-new` skill (Part XI §15.4). An ADR is required for changes to Part I sections 3–5 (architecture, conventions, data model) and for scope changes at a phase gate; link it from this appendix.

### A.2 ADR-001 — License: AGPL-3.0

- **Date:** Week 0 (W0-04). **Status:** proposed (accept in Week 0). **Affected:** Part I §1, Part VII §11.1.
- **Context:** self-hosted, network-facing web app; open source from the start; two maintainers; contributors with no CLA. A permissive license would allow a hosted fork without contributing back; a strong copyleft keeps forks open. Dependencies must be compatible.
- **Decision:** license the project under **AGPL-3.0**. Keep a repository-level `LICENSE`; do not add per-file headers unless a real need appears. Accept AI-assisted contributions under the same license with disclosure (Part XI §15.8).
- **Consequences:** self-hosters and contributors have clear terms; service operators must publish their fork; some companies will avoid AGPL — accepted. CI fails on incompatible dependency licenses from day 1; Tiptap extensions must be MIT-compatible (no "Pro").
- **Alternatives:** MIT (simpler, allows closed hosted forks — rejected), GPL-3.0 (misses the network-use case — rejected), dual license (complexity for two maintainers — deferred).

### A.3 ADR-002 — Search tokenization for English + Japanese

- **Date:** Week 0 (draft), accepted before S6-01. **Status:** proposed. **Affected:** Part I §4.2 (`DEFAULT_LOCALE`), §5.6, §6.10, §6.15; Part V S6-01/02/03.
- **Context:** PostgreSQL `simple` splits on spaces, so a Japanese phrase would become one giant token; `ts_headline` operates on tokenized text and cannot make readable snippets. Content and UI are English + Japanese; no external search service is allowed (privacy, self-hosting).
- **Decision:** tokenize in the application with a pure `tokenizeForSearch(text)` in `packages/core`: NFKC normalize + lowercase, split into CJK and non-CJK runs, emit overlapping **bigrams** for CJK runs and word tokens (keeping `-`/`_` in identifiers) for the rest; store in `search_title`/`search_body` and build the `tsvector` with `simple`. On the query side join a CJK run's bigrams with `<->`, AND separate words, and add `:*` prefix for trailing Latin words; one-character CJK queries use the trigram/ILIKE path with a UI hint. Snippets are built in the app from `body_text`.
- **Consequences:** correct substring-style Japanese search with no external service; stored token columns are larger and must be rebuilt by `search:reindex`; queries with non-adjacent characters do not match (documented, intentional); stemming is off (`running` ≠ `run`) and prefix matching is on for Latin text (documented).
- **Alternatives:** `pg_trgm` only (too many false positives for CJK), external search engine (violates self-hosting/privacy), MeCab-based morphological analysis (extra native dependency, harder install).
- **Verification:** fixtures in §6.10: `システム設計書の更新` found by `設計`, `設計書`, `システム設計`, `ｼｽﾃﾑ`, `システム`; not found by `設書`.

### A.4 Suggested future ADRs

| ADR | When | Decision |
|---|---|---|
| 004 | Sprint 2 | Ranks: one project-wide fractional index shared by board and backlog |
| 005 | Sprint 4 | Editor: Tiptap extensions and the MIT-only license rule |
| 006 | Sprint 7 | Realtime: SSE + `LISTEN/NOTIFY` instead of WebSockets/Yjs |
| 007 | Sprint 9 | Import credential storage: AES-256-GCM in `import_secrets` (Confluence in v1; Jira post-v1) |
| 008 | Sprint 9 | Confluence version-history policy (50 cap vs latest only) |
| 009 | Sprint 11 | v1.1 priorities (OIDC SSO vs public REST API vs opt-in AI) |

## Appendix B — Glossary

| Term | Meaning |
|---|---|
| App / `@app/*` | Placeholder product name and npm scope until W0-01 chooses the real one |
| AC | Acceptance criterion; section 6/7 testable condition referenced by a task |
| ADR | Architecture Decision Record; required for changes to sections 3–5 |
| Agent / skill / subagent | Dev-time assistant, committed skill in `.claude/skills/`, read-only reviewer; none is a runtime dependency |
| Backlink | A page/issue that references the current entity, from `entity_links` |
| Bigram | Two consecutive CJK characters, the search index unit for Japanese (ADR-002) |
| Bigram phrase | Adjacent bigrams joined with `<->` in a search query |
| Burndown | Sprint report of ideal vs remaining estimate from `sprint_daily_stats` |
| `can()` | Central permission check in `packages/core` used by every service |
| Cut line | Ordered list of features to drop first if the schedule slips (Part I §2.3) |
| d | Dev-day; ~1 productive developer day |
| Default role | Minimum role every active user has on a resource; `null` means private |
| Dry run | Import pass that produces the mapping/report but writes no domain rows |
| Effective role | Higher of explicit membership role and `default_role`; instance admins are Admin everywhere |
| Entity link | Row in `entity_links` recording a reference from content to a user/issue/page |
| External ID | Source-system identifier used with `external_source` for idempotent imports |
| Fast-check / property test | Generative test asserting invariants of pure functions |
| Fractional index / rank | String key between two neighbours enabling order changes without renumbering |
| Gate | End-of-phase go / go-with-cuts / no-go decision (Part V-a) |
| Graphify | Dev-time knowledge graph of code + docs; `GRAPH_REPORT.md` is a navigation map, not proof |
| IME | Input Method Editor; Japanese composition — Enter must not submit mid-composition |
| Instance admin | User with `is_admin`; Admin everywhere, with a "Viewing as instance admin" banner |
| Keyset pagination | Cursor-based paging using sort keys; invisible infinite scroll in the list view |
| Magic link | One-time sign-in URL; GET shows a confirm page, POST consumes the token |
| Migration | Forward-only Drizzle schema change; never edit after merge |
| NFKC | Unicode normalization used before CJK tokenization |
| `NOT_FOUND` | Deliberate response for a resource the caller cannot see, to avoid leaking existence |
| Optimistic locking | `version` column; second writer gets `CONFLICT` instead of overwriting |
| Phase gate | See Gate |
| Placeholder user | Synthetic user for an Atlassian account ID; merged into a real user later (§7.5) |
| Rank rebalance | CLI repair of a project's rank strings (`ranks:rebalance`) |
| Sandy fixture | Sanitized Atlassian API response safe to commit (skill `importer-fixture`) |
| SSE | Server-Sent Events; live updates via `/api/events` + Postgres `LISTEN/NOTIFY` |
| Story point / hour | Per-project estimate unit; both supported in v1 |
| Subtask / epic | Issue hierarchy levels; max depth 3 (Part I §5.5) |
| tRPC router | Typed API surface; every procedure validates with Zod and calls `core` |
| Version (page) | Snapshot in `page_versions`; Restore creates a new version from an old one |

## Appendix C — Decision log

Append one line per decision; link the ADR or gate notes. Format: `date — decision — deciders — part/section`.

```md
YYYY-MM-DD — Product name "<name>" chosen; @app/* replaced — Dev A, Dev B — all parts
YYYY-MM-DD — AGPL-3.0 accepted — Dev A, Dev B — ADR-001
YYYY-MM-DD — Application-side CJK bigram tokenization accepted — Dev A, Dev B — ADR-002
YYYY-MM-DD — Week 0 tooling split: T0 core tools kept, optional tools deferred — Dev A, Dev B — Part IX W0-08
2026-12-02 — Jira Cloud importer deferred to post-v1/v2; v1 ships Confluence Cloud import and the shared importer foundation — Product/engineering — Part XII, Part V, Part V-a, Part III
...
```

Gate entries must include the outcome (`go` / `go-with-cuts` / `no-go`), the cut items, and who decided (Part V-a gate rules).

## Appendix D — Open questions and TBD

| # | Question | Decision needed by | Owner | Current default |
|---|---|---|---|---|
| Q1 | Product name and GHCR handle | Week 0 (W0-01) | both | `@app/*` placeholder |
| Q2 | Accept ADR-001 and ADR-002 formally | Week 0 (W0-04) | both | Proposed in appendix A |
| Q3 | Pilot teams and their timezones | Week 0 (W0-07) | both | 2–3 teams, one Japanese, one migrating |
| Q4 | Estimate field used for post-v1 Jira import (story points vs time tracking) | v2 Jira Map step | Dev B | Per-project `estimate_unit`, configured by admin |
| Q5 | Confluence version-history import: full (cap 50) or latest only | Gate M4 / Sprint 9 Map step | both | Full if schedule allows; cut-line item 1 otherwise |
| Q6 | Gantt drag-to-create dependencies in or out | Gate M4 | both | In; cut-line item 2 if slipping |
| Q7 | Docs engine: Docusaurus vs Astro Starlight | Sprint 10 (S10-08) | Dev B | Optional tool; plain Markdown in `docs/` is the fallback |
| Q8 | Stryker weekly vs per-PR | Sprint 2 | Dev B | Weekly only, on `core/permissions` |
| Q9 | v1.1 priority after release | Sprint 11 retro | both | OIDC SSO / public REST API / opt-in AI; Jira importer is the first v2 epic |
| Q10 | Instance timezone default for the pilot | Sprint 1 | Dev A | `UTC`; pilots set e.g. `Asia/Tokyo` |

None of these change the cut line or the "never cut" list; resolve defaults unless an ADR says otherwise.

## Appendix E — References

- Full plan index: [README.md](README.md)
- Foundations: [00-foundations.md](00-foundations.md)
- Feature specs: [06-feature-specifications.md](06-feature-specifications.md)
- Importers: [07-importers.md](07-importers.md)
- Design system: [08-design-system.md](08-design-system.md)
- Sprint roadmap: [09-roadmap.md](09-roadmap.md), phase roadmap: [09a-phase-roadmap.md](09a-phase-roadmap.md)
- Ways of working: [10-ways-of-working.md](10-ways-of-working.md)
- Open source: [11-open-source-setup.md](11-open-source-setup.md)
- Risks: [12-risks.md](12-risks.md), Week 0: [13-week0-day1.md](13-week0-day1.md)
- AI tooling: [15-ai-tooling.md](15-ai-tooling.md)
- Post-v1/v2: [16-post-v1.md](16-post-v1.md)
- External tool referenced by Part XI: [graphify](https://github.com/safishamsi/graphify) (installed as `graphifyy` from PyPI)

## Appendix F — Task ID conventions

| Prefix | Meaning | Defined in |
|---|---|---|
| `T0-xx` | Week 0 tooling tasks | Part IX §13.1 / Part XI §15.6 |
| `W0-xx` | Week 0 operational and product tasks | Part IX §13.2 |
| `S1-xx` … `S11-xx` | Sprint tasks; middle number is the sprint | Part V, Sprints 1–11 |
| `Sxx-review` | Sprint-end demo, retro, security review, graph update | Part V, Part VI §10.1 |
| R-xx | Risks | Part VIII §12.1 |
| Qx | Open questions | Appendix D |
| ADR-NNN | Architecture decision records | Appendix A |
