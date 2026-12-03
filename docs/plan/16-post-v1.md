# Project Plan — Part XII: Post-v1 and v2 plan

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). This plan starts
after v1.0. It is not part of the v1 commitment and may be re-ordered at the v1.0 retrospective.*

## 16.0 Status and principles

**Status:** living post-v1 plan. The v1 release remains defined by Parts V and V-a. This document
records work that was deliberately moved out of v1 so it is not lost or silently re-added. The
broader Jira-baseline candidate backlog is in [`../future-features.md`](../future-features.md).

**Decision (2026-12-02):** the Jira Cloud importer is post-v1. v1 ships the Confluence Cloud
importer and the shared importer foundation; the Jira contract, mappings, and acceptance criteria
remain in [Part III](07-importers.md) for the v2 implementation. See Appendix C in
[14-appendices.md](14-appendices.md).

**Principles**

1. **v1 first.** No post-v1 work starts until v1.0 is released and its pilot severity-1 issues are
   closed.
2. **Reuse the v1 contracts.** Jira uses the same `import_runs`, idempotency harness, Atlassian
   client, `adfToDoc`, placeholder users, and reporting as Confluence.
3. **Same never-cut rules.** Importer idempotency, credential handling, authz, backup/restore, and
   security review are never traded for schedule.
4. **One epic at a time.** Finish Jira before starting multiplayer or platform expansion.

## 16.1 v1.1 candidates

These are small, already-specified items deferred from v1. Prioritize at the v1.0 retrospective.

| Candidate | Source | Why it is a candidate |
|---|---|---|
| Email digest | §6.11 cut line item 4 | Instant email coalescing exists; digest needs a scheduler |
| Per-space page templates | §6.8 cut line item 5 | Built-in templates ship in v1 |
| Shared saved filters | §6.5 cut line item 6 | Personal filters ship in v1 |
| Page diff view | §6.8 cut line item 7 | Restore ships in v1 |
| Markdown import | §6.8 cut line item 8 | Export ships in v1 |
| OIDC SSO | Part I §2.2, ADR candidate | Removes local-account friction for larger teams |
| Public REST API | Part I §2.2 | tRPC remains internal in v1 |
| Yjs multiplayer editing | Part I §2.2 | v1 uses optimistic locking |
| Opt-in AI summaries/search | Part XI §15.10 | Must remain opt-in and self-host friendly |

## 16.2 v2 epic — Jira Cloud importer

**Goal:** import a real Jira Cloud project end to end, twice, with a trustworthy report, using the
same safety guarantees as the v1 Confluence importer.

**Scope:** the task IDs `S8-01`, `S8-02`, `S8-04`–`S8-09` are moved here unchanged for traceability.
`S8-03` (`adfToDoc`) is shared with Confluence and is executed in v1 Sprint 7; it is not repeated.

| Phase | Tasks | Outcome |
|---|---|---|
| V2-J1 Discovery and mapping | S8-01 | Projects, statuses, users, estimate field, collision choices, dry run |
| V2-J2 Issues and content | S8-02, S8-04 | Hierarchy, links, sprints, labels, ranks, ADF/wiki bodies, comments, attachments, key aliases (S8-03 converter already shipped in v1) |
| V2-J3 Product surface | S8-05, S8-07 | Import UI steps, progress, report download, rate-limit/resume/cancel, secret-safe errors |
| V2-J4 Proof | S8-06, S8-08, S8-09 | Double-run idempotency, 100k-issue fixture, security review, retro |

**Entry criteria**

- v1.0 is released; the pilot is stable.
- The v1 Confluence importer and shared client are in production.
- Sanitized Jira fixtures are committed; no real tenant data enters the repo or an AI session.
- Import credential storage and `import_runs`/`import_items` are already exercised by Confluence.

**Exit criteria**

- A dry run with 1,000 Jira issues writes zero domain rows and lists every unmapped field/type/link.
- A second run creates nothing and reports `updated`/`skipped` for everything (never cut).
- Moved Jira keys redirect through `issue_key_aliases`; hierarchy, links, sprints, labels, comments,
  attachments, and Japanese ADF content are covered by golden fixtures.
- No credential appears in config, payloads, logs, fixtures, reports, or git.
- 100k-issue fixture completes with visible progress and bounded memory.
- Cross-source links to Confluence pages resolve; links to unselected targets become warnings.

**Estimated effort:** 10.5 dev-days for the Jira-only tasks, plus the 1.5-day shared ADF converter
already counted in v1. This is intentionally outside the v1 total.

## 16.3 v2 themes after Jira

| Theme | Candidate work | Gate |
|---|---|---|
| Realtime | Yjs multiplayer, durable SSE/websocket service, presence | After Jira |
| Platform | OIDC SSO, public REST API/OpenAPI, webhooks | After Jira |
| Knowledge | Page diff, per-space templates, Markdown import | After Jira |
| Operations | Virus scanning hook, image thumbnails, backup automation | After pilot feedback |
| AI | Opt-in summaries/semantic search with no default external calls | Separate privacy ADR |

## 16.4 Non-goals

- Jira Server/Data Center import (Cloud REST only).
- Full Jira custom-field, scheme, automation, or workflow post-function fidelity.
- Writing anything back to Atlassian.
- Real-time multiplayer in v2 unless the Yjs ADR is accepted.
- Multi-tenant SaaS operation.

## 16.5 Decision log

| Date | Decision | Owner |
|---|---|---|
| 2026-12-02 | Jira Cloud importer moved from v1 Sprint 8 to post-v1/v2; v1 keeps Confluence and the shared importer foundation. | Product/engineering |
