# Feature roadmap — Jira and Confluence gaps

Status: **living gap analysis, not a commitment.** This document compares Vectorize with Jira
Cloud and Confluence Cloud and lists candidate work with a priority. The sprint checklist lives in
the repository-root
[`ROADMAP.md`](https://github.com/SAR-dev/Vectorize/blob/develop/ROADMAP.md); the detailed product contract remains
[`docs/plan/`](plan/README.md).

Priority key:

- **P0** — switching blocker; a team cannot replace Jira/Confluence without it.
- **P1** — required for a credible replacement in a 10–50 person team.
- **P2** — differentiation, scale, or quality-of-life.
- **P3** — enterprise/platform maturity; validate demand first.
- **Later** — deliberately deferred until the core is stable.

## 1. Current baseline (v0.1.x)

- Four issue views (list, board, backlog, timeline/Gantt), query DSL, saved personal filters.
- Custom workflow statuses/transitions per project; sprints; labels; issue links and blocked state.
- Invite-only passwordless auth, TOTP two-factor, instance admins, project/space roles and member
  management with last-admin protection.
- Spaces with hierarchical pages, versions, comments, attachments, templates, search, and ZIP export.
- Confluence Cloud importer: discovery/mapping, dry run, idempotent commit, versions (latest 50),
  comments, attachments, labels → page tags, placeholders/merge, resume/cancel, CSV/JSON reports.
- English/Japanese UI, CJK search, light/dark tokens, installable PWA with offline fallback.

## 2. Jira Cloud gaps

| Area | Jira baseline | Vectorize today | Candidate work | Priority |
|---|---|---|---|---|
| Import | Jira Cloud import, CSV import | Confluence only | Jira Cloud importer (epic), CSV import/export | **P0** |
| Issue model | Custom issue types, custom fields, screens, field schemes | Fixed types/fields | Custom fields, issue-type schemes, field configuration | **P0** |
| Workflow | Workflow schemes, conditions, validators, post-functions | Per-project statuses and transitions | Shared workflow schemes, conditions/validators, post-functions | P1 |
| Agile board | Board configuration, swimlanes, WIP limits, quick filters | Fixed status columns, drag/drop | Board config, swimlanes, WIP limits, quick filters | P1 |
| Sprints | Capacity, velocity, burndown, sprint report | Start/complete sprint, snapshots | Capacity, velocity, burndown, sprint report | P1 |
| Backlog | Epics, versions, bulk planning | Rank + sprint assignment | Epic swimlanes, version assignment, bulk planning | P1 |
| Releases | Versions, fix versions, release hub | None | Components, versions, release progress | P1 |
| Time | Worklogs, remaining estimate, time reports | Estimate only | Worklogs, remaining estimate, time reports | P1 |
| Reporting | Dashboards, gadgets, created/resolved, epic/version reports | Basic counts, sprint snapshots | Standard agile reports, then dashboards | P1 |
| Query | JQL, shared filters, subscriptions | Query DSL, personal filters | JQL-compatible subset, shared filters, subscriptions | P1 |
| Automation | Rules, triggers, conditions, actions | None | Small safe rule builder (assign/transition/notify) | P1 |
| Permissions | Groups, project roles, permission schemes, issue security | Project/space roles, viewer/editor/admin | Groups, permission schemes, issue-level security | P1 |
| API | REST API, webhooks, OAuth apps | Internal tRPC | Public REST API, tokens, webhooks | P1 |
| Notifications | Watch, mention, digest, unsubscribe | In-app + coalesced email, preferences | True daily digest, unsubscribe, mention completion | P1 |
| Roadmap | Timeline, dependencies, capacity | Timeline, dependency arrows, conflicts | Baselines, capacity planning, cross-project roadmap | P2 |
| Mobile | Native apps | Responsive web + PWA | Mobile triage/PWA polish | P2 |
| Enterprise | SSO, SCIM, audit log, data residency | Local accounts + TOTP | OIDC/SAML, SCIM, audit log | P3 |
| Service mgmt | Queues, SLAs, portals | None | Evaluate after core parity | Later |
| Marketplace | Apps/integrations | None | First-party integrations only | Later |
| AI | Atlassian Intelligence | None | Opt-in summaries, semantic search, duplicate detection | Later |

## 3. Confluence Cloud gaps

| Area | Confluence baseline | Vectorize today | Candidate work | Priority |
|---|---|---|---|---|
| Import fidelity | Full space export/import | CLI importer; labels/tags, comments, attachments, latest 50 versions | Browser-driven Connect/Discover/Map/Commit; page moves on rerun; full report filters | P1 |
| Restrictions | Space/page restrictions, inherited permissions | Not imported; imported spaces private | Import restrictions as warnings + optional group/role mapping | P1 |
| Comments | Inline/anchored + footer comments | Footer comments, one reply level | Inline comments and anchors | P1 |
| Page history | Full version history, diff, restore | Latest 50 versions, no diff UI | Page diff, restore from version, historical titles | P1 |
| Templates | Space/page templates, blueprints | `is_template` flag only | Per-space templates and page creation from template | P1 |
| Macros | Large macro ecosystem | info/note/warning/tip, expand, code; others placeholders | More first-party macros (toc, jira links, children, excerpt) | P2 |
| Content types | Blog posts, databases, whiteboards | Pages only | Explicit "not imported" reporting; blog posts as pages later | P2 |
| Collaboration | Real-time co-editing, presence | Single-editor optimistic concurrency | Yjs collaboration (post-v1) | P2 |
| Search | Space/page scoped search, attachments | CJK search, issues/pages | Scoped search, attachment text search | P2 |
| File versions | Attachment version history | Current file only | Attachment versions | P2 |
| Labels | Labels on pages/comments/attachments | Page labels only | Comment/attachment labels | P3 |
| Permissions groups | Confluence groups and space permissions | App roles only | Group mapping during import | P3 |
| Analytics | Page analytics, popular content | None | Privacy-respecting page views (opt-in) | Later |

## 4. Cross-cutting quality gaps

| Area | Gap | Priority |
|---|---|---|
| E2E coverage | Board drag/drop, Gantt drag/resize, comment/time-log flows, attachment upload/download, space member management, import UI/report download, language switching, notification inbox | P1 |
| Performance | 500-bar timeline benchmark, 1,000-page import benchmark, k6 budgets at large seed | P1 |
| Accessibility | Full axe pass on every admin/form state, focus trap for the issue detail panel | P1 |
| Offline/PWA | Authenticated data is not cached (intentional); no install prompt UI | P2 |
| Observability | No external metrics/tracing; worker heartbeat is minimal | P2 |
| Operations | Page/attachment retention job; S3 driver; multi-arch images | P1/P2 |
| Security | Recovery codes for TOTP; admin reset flow; audit log | P1/P3 |

## 5. Suggested sequencing

1. **Switching blockers (P0):** Jira Cloud importer, CSV import, custom fields/types.
2. **Team replacement (P1):** board configuration, agile reports, worklogs/versions, shared filters,
   permissions/issue security, public API, Confluence restrictions/diff/inline comments.
3. **Polish and scale (P2):** roadmap/capacity, PWA/mobile, macro coverage, search scopes,
   collaboration, observability.
4. **Enterprise (P3):** SSO/SCIM, audit/compliance, first-party integrations, AI after a privacy ADR.

## 6. Related documents

- [Future features backlog](future-features.md)
- [Known limitations](limitations.md)
- [Feature inventory](features.md)
- [Post-v1 plan](plan/16-post-v1.md)
- [Sprint checklist](https://github.com/SAR-dev/Vectorize/blob/develop/ROADMAP.md)
