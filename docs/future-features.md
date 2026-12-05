# Future features — Jira as the baseline

Status: living backlog, not a commitment. Ordering is revisited at each release retrospective.

This document lists features Vectorize could add after v1. The current shipped/deferred boundary is
also summarized in [`deferred.md`](deferred.md). It uses **Jira Cloud as the reference for
table-stakes issue tracking**: a small team switching from Jira should not lose the workflow pieces
it depends on. Jira is the baseline, not the blueprint — Vectorize should not copy Jira's
configuration depth, plugin marketplace, or engagement mechanics.

Related documents:

- [Current feature inventory](features.md)
- [Known limitations](limitations.md)
- [Post-v1 and implementation plan](https://github.com/SAR-dev/Vectorize/blob/develop/IMPLEMENTATION_PLAN.md)
- [Architecture](architecture.md)
- [UI guide](ui-guide.md)

## 1. What “Jira standard” means here

A team considering Vectorize usually asks four questions:

1. Can we model our workflow without fighting the tool?
2. Can we bring our Jira history and Confluence pages with us?
3. Can we report on delivery without exporting to spreadsheets?
4. Can we administer users, permissions, and integrations safely?

The backlog is therefore grouped by **switching parity**, **differentiation**, and **platform
maturity**. “Jira has it” is necessary context, not sufficient priority.

## 2. Current baseline

Vectorize already ships:

- Projects with list, board, backlog, and timeline views.
- Issues with hierarchy, workflow, sprints, labels, links, comments, watchers, attachments, and
  trash.
- A query language over status, type, priority, people, dates, labels, sprints, and blocked state.
- Spaces with hierarchical pages, versions, comments, attachments, templates, and export.
- CJK-aware search and a keyboard-first command palette.
- Passwordless auth, project/space roles, private defaults, and instance admin.
- A Confluence Cloud importer with dry run, idempotent reruns, comments, versions, attachments,
  page labels → tags, placeholder users, resume/cancel, and admin CSV/JSON run reports.
- Light/dark themes, English/Japanese catalogs, and a token-driven design system.

The largest Jira-parity gaps are custom fields, components/versions, worklogs, shared filters,
board configuration, agile reports, dashboards, automation, groups/permission schemes, a public API,
and the Jira importer itself.

## 3. Capability matrix

Priority key:

- **P0** — switching blocker or release-critical.
- **P1** — needed for a credible Jira replacement in a 10–50 person team.
- **P2** — differentiation or scale.
- **P3** — enterprise/platform maturity.
- **Later** — validate before committing.

| Area | Jira baseline | Vectorize today | Candidate | Priority |
|---|---|---|---|---|
| Import | Jira Cloud import, CSV import | CLI-first Jira Cloud and Confluence import | Admin Jira mapping UI, custom fields, worklogs, resume/cancel | P0 |
| Issue model | Custom issue types, fields, screens, schemes | Fixed issue fields and types | Custom fields, type schemes, field schemes | P0 |
| Workflow | Workflow schemes, conditions, validators, post-functions | Per-project statuses and transitions | Conditions/validators, project workflow schemes | P1 |
| Agile | Board config, swimlanes, WIP limits, quick filters | Fixed status columns, drag-and-drop | Board configuration, swimlanes, WIP limits | P1 |
| Sprints | Capacity, velocity, burndown, sprint report | Start/complete sprint and snapshots | Capacity, velocity, burndown, sprint report | P1 |
| Backlog | Rank, sprint assignment, epics, versions | Rank and sprint assignment | Epic swimlanes, version assignment, bulk planning | P1 |
| Releases | Versions, fix versions, release hub | None | Components, versions, release progress | P1 |
| Time | Worklogs, estimates, time tracking reports | Estimate field only | Worklogs, remaining estimate, time reports | P1 |
| Reporting | Dashboards, gadgets, created/resolved, version, epic reports | Basic counts and sprint snapshots | Dashboards and standard agile reports | P1 |
| Query | JQL, saved filters, subscriptions | Custom query DSL, personal saved filters | JQL-compatible subset, shared filters, subscriptions | P1 |
| Automation | Rules, triggers, conditions, actions | Creation-time type/priority rules with assign, priority, status, and notify actions | Status-change triggers, compound conditions, audit log, webhook actions | P1 |
| Permissions | Groups, project roles, permission schemes, issue security | Per-resource viewer/editor/admin | Groups, role schemes, issue-level security | P1 |
| API | REST API, webhooks, OAuth apps | Internal tRPC | Public REST API, webhooks, tokens | P1 |
| Notifications | Watch, mention, digest, unsubscribe | In-app and coalesced instant email | Digest, unsubscribe, page email, mention completion | P1 |
| Docs | Confluence pages, inline comments, page diff | Pages, comments, versions, templates | Page diff, inline comments, per-space templates | P2 |
| Search | JQL, filters, saved searches | CJK-aware search and query DSL | Semantic/assistive search, saved searches | P2 |
| Roadmap | Timeline, dependencies, capacity | Timeline view | Dependencies, capacity, baselines | P2 |
| Mobile | Jira mobile apps | Responsive web | PWA, mobile triage flow | P2 |
| Enterprise | SSO, SCIM, audit log, data residency | Passwordless local accounts | OIDC/SAML, SCIM, audit log | P3 |
| Service management | Queues, SLAs, portals, incidents | None | Evaluate after core parity | Later |
| Marketplace | Apps and integrations | None | Opinionated first-party integrations only | Later |
| AI | Atlassian Intelligence | None | Opt-in summaries, semantic search, duplicate detection | Later |

## 4. Prioritized backlog

### 4.0 Priority summary

| Epic | Priority | Target |
|---|---|---|
| Jira Cloud importer | P0 | v2.0 |
| Custom fields and field schemes | P0 | v1.2 |
| Issue types and schemes | P0 | v1.2 |
| Components and versions/releases | P1 | v1.2 |
| Worklogs and time tracking | P1 | v1.2 |
| Board configuration | P1 | v1.3 |
| Agile reports | P1 | v1.3 |
| Roadmap and dependencies | P1 | v2.1 |
| Shared filters and subscriptions | P1 | v1.3 |
| Query language parity | P1 | v1.3 |
| Automation | P1 | v2.0 |
| Groups, roles, and issue security | P1 | v2.0 |
| Public REST API and webhooks | P1 | v2.0 |
| Dashboards | P1 | v2.0 |
| Notification completion | P1 | v1.1 |
| CSV import/export | P1 | v1.2 |
| Document-first links | P2 | v2.x |
| Search differentiators | P2 | v2.x |
| Calm work management | P2 | v2.x |
| Mobile/PWA | P2 | v2.1 |
| Self-host maturity | P2 | v1.1–v2.1 |
| SSO and provisioning | P3 | v2.1 |
| Audit and compliance | P3 | v2.1 |
| First-party integrations | P3 | After platform decision |
| AI assistance | P3 | After privacy ADR |

### P0 — switching blockers

#### 4.1 Jira Cloud importer

**Why:** the single largest reason a Jira team will not switch.

**Shipped in Increments 14–15:** discovery/dry run, project/status/type/user mapping, issues,
hierarchy, sprints, labels/components/versions, supported custom fields, worklogs, comments, links,
aliases, attachments, external metadata, cancellation, idempotent reruns, and the admin config
builder. See
[`jira-parity/increment-14-jira-cloud-importer.md`](jira-parity/increment-14-jira-cloud-importer.md)
and
[`jira-parity/increment-15-jira-import-completion.md`](jira-parity/increment-15-jira-import-completion.md).
Still outstanding: per-field mapping UI, issue history/watchers, mid-run resume, and the 100k-issue
proof.

**Scope**

- Projects, statuses, issue types, users, priorities, labels, components, versions, sprints, and
  custom-field definitions.
- Issues, hierarchy, links, comments, attachments, worklogs, and ADF/wiki bodies.
- Key aliases for moved issues.
- Dry run, per-item outcomes, warnings, resumable runs, and credential handling.
- Mapping for users, statuses, issue types, and custom fields.
- Idempotent reruns.

**Acceptance**

- A 1,000-issue dry run writes zero domain rows and lists every unmapped field.
- A second run creates nothing.
- Moved keys redirect.
- Japanese ADF content, attachments, comments, and worklogs round-trip.
- No credential appears in logs, fixtures, reports, or git.

#### 4.2 Custom fields and field schemes

**Why:** Jira teams model environment, customer, severity, team, and compliance data as fields.

**Scope**

- Field types: short text, long text, number, date, select, multi-select, user, checkbox, URL.
- Per-project field configuration: required, default, visibility.
- Field values on create, edit, filters, board cards, and detail panel.
- Import/export of field definitions and values.

**Acceptance**

- Fields can be added without a migration per field.
- Required-field validation is enforced at the API boundary.
- Filters and search can target fields.
- Jira custom-field import maps supported types and reports unsupported ones.

#### 4.3 Issue types and schemes

**Scope**

- Custom issue types in addition to epic/story/task/bug/subtask.
- Per-project type availability.
- Default type and hierarchy rules.
- Type-specific fields.

**Acceptance**

- A project can disable unused types.
- Hierarchy rules remain valid.
- Boards and filters handle custom types without special cases.

### P1 — credible Jira replacement

#### 4.4 Components and versions/releases

- Components per project.
- Fix versions and affects versions.
- Release progress, unresolved count, and release notes.
- Filtering and grouping by component/version.

#### 4.5 Worklogs and time tracking

- Log work against an issue with date, duration, and comment.
- Remaining estimate and original estimate.
- Per-user and per-project time reports.
- Worklog permissions and audit trail.

#### 4.6 Board configuration

- Column-to-status mapping.
- Swimlanes by assignee, epic, priority, or label.
- Quick filters.
- WIP limits with visual warnings.
- Card field selection.

#### 4.7 Agile reports

- Sprint burndown.
- Velocity.
- Cumulative flow.
- Created vs resolved.
- Epic progress.
- Version progress.
- Control chart.

Reports should use the existing sprint snapshots where possible.

#### 4.8 Roadmap and dependencies

- Timeline dependencies with visual links.
- Capacity per assignee/team.
- Baselines and “what changed” view.
- Release markers.
- Cross-project roadmap for instance admins.

#### 4.9 Shared filters and subscriptions

- Share a saved filter with a project, space, or instance.
- Subscribe to a filter by email.
- Pin filters to the sidebar.
- Permission-aware filter results.

#### 4.10 Query language parity

- Keep the existing compact DSL, but add a Jira-compatible subset:
  - `project =`, `status in`, `assignee = currentUser()`
  - `created >= -7d`, `updated <= -1w`
  - `labels in`, `component =`, `fixVersion =`
  - `ORDER BY` for saved filters/reports.
- Preserve CJK-aware free text and parameterized SQL.
- Document the compatibility boundary explicitly.

#### 4.11 Automation

Shipped through Increments 5–6: project-admin rules for issue creation, status changes, and comments;
all/any compound conditions for type, priority, label, component, sprint, status, and custom fields;
preview; and run history. See
[`jira-parity/increment-6-automation-depth.md`](jira-parity/increment-6-automation-depth.md).

Still planned:

- Trigger: field changed and scheduled.
- Condition: nested condition groups and more field types.
- Action: assign, set field, add label, transition, comment, notify.
- Dry-run/test mode.
- Execution log and loop protection.

Do not ship a general scripting runtime or arbitrary HTTP actions in the first version.

#### 4.12 Groups, roles, and issue security

Shipped through Increment 7: instance groups, project group grants, a viewer/editor permission
matrix, per-project issue security levels, and an access-review page. See
[`jira-parity/increment-7-issue-security-and-permissions.md`](jira-parity/increment-7-issue-security-and-permissions.md).

Still planned:

- Custom named project roles.
- Space permission schemes.
- Default security schemes, field-level security, and bulk assignment.

#### 4.13 Public REST API and webhooks

Shipped through Increment 8: token-authenticated project/issue reads, issue create/update, comments,
transitions, project metadata, OpenAPI 3.0, stable errors, and per-process rate limits. See
[`jira-parity/increment-8-write-api-and-openapi.md`](jira-parity/increment-8-write-api-and-openapi.md).

Still planned:

- Webhooks for issue/comment events with signing and retry.
- Attachments, bulk operations, and idempotency keys.
- Search endpoint, shared rate limiting, and generated client SDKs.
- No write-back to Atlassian.

#### 4.14 Dashboards

- Personal and shared dashboards.
- Gadgets: assigned to me, filter results, sprint health, created/resolved, recent activity.
- Permission-aware gadget data.
- Dashboard export/print.

#### 4.15 Notification completion

- Daily/weekly digest.
- One-click unsubscribe.
- Page-edit and page-comment email.
- Mention notifications from the editor.
- Per-project notification overrides.
- Quiet hours by user timezone.

#### 4.16 CSV import/export

- Export issues with field mapping.
- Import issues with validation preview.
- Idempotency by external key.
- Error report download.

### P2 — differentiation

#### 4.17 Document-first links

- Backlinks between issues and pages.
- “Decisions” and “Research” page types.
- Link previews in the editor.
- Page diff and inline comments.
- Per-space page templates.
- Markdown import.

#### 4.18 Search differentiators

- Saved searches with mixed issue/page results.
- Japanese and English query suggestions.
- “Why this result” ranking explanation.
- Semantic search as an opt-in, self-host-friendly index.
- Search analytics for admins without leaking private titles.

#### 4.19 Calm work management

- Focus mode that hides non-essential chrome.
- Notification batching by project.
- “What changed since I last looked” summary.
- Workload view without leaderboard mechanics.
- Weekly team digest.

#### 4.20 Mobile/PWA

- Installable PWA.
- Mobile triage: inbox, assigned issues, quick status change, comment.
- Offline draft preservation.
- Camera/file upload.
- Japanese IME-safe forms.

#### 4.21 Self-host maturity

- S3-compatible storage driver.
- Deployed worker/scheduler in the reference stack.
- Backup/restore verification and retention.
- Helm chart or compose profiles for small HA.
- Upgrade and rollback guide.
- Structured logs, metrics, and traces.
- SBOM and image signing.

### P3 — enterprise and platform

#### 4.22 SSO and provisioning

- OIDC and SAML.
- SCIM user/group provisioning.
- Domain verification and enforced SSO.
- Session policy and admin break-glass.

#### 4.23 Audit and compliance

- Admin audit log.
- Issue security audit.
- Data export and deletion workflow.
- Retention policies.
- Data residency option.
- Access review reports.

#### 4.24 First-party integrations

Only after a platform decision and security review:

- GitHub/GitLab issue links and commit references.
- Slack/Teams notifications.
- Calendar feed.
- Email-to-issue.
- Generic inbound webhook.

These require revisiting the “SMTP, S3, and Atlassian only” runtime rule.

#### 4.25 AI assistance

Opt-in only:

- Issue summaries.
- Duplicate detection.
- Field and label suggestions.
- Natural-language query drafting.
- Page-to-issue extraction.
- Semantic search.

Requirements: no default external calls, explicit provider configuration, redaction, audit, and a
self-host path.

## 5. Suggested sequencing

| Release | Focus | Candidate work |
|---|---|---|
| v1.1 | Close v1 rough edges | Digest/unsubscribe, mentions, page diff, S3 driver, worker deploy, Confluence importer polish, admin i18n, board/backlog pagination |
| v1.2 | Jira switching foundation | Custom fields, issue type schemes, components, versions/releases, worklogs, CSV export |
| v1.3 | Planning and reporting | Board configuration, agile reports, shared filters, query parity, dashboards |
| v2.0 | Jira parity release | Jira Cloud importer, automation, groups/roles, issue security, REST API, webhooks |
| v2.1 | Scale and platform | Roadmap dependencies/capacity, PWA, SSO, audit log |
| v2.x | Differentiation | Document-first links, semantic search, calm-work features, first-party integrations |

This ordering is intentionally conservative: the importer comes after the data model it needs to
populate, and reporting comes after the fields and versions it reports on.

## 6. Non-goals

- Full Jira plugin marketplace or third-party app runtime.
- Bit-for-bit Jira workflow post-function compatibility.
- Jira Service Management parity in v2.
- Writing back to Jira or Confluence.
- Multi-tenant SaaS operation.
- Engagement mechanics: streaks, points, leaderboards, or notification games.
- Infinite per-project configuration without guardrails.
- AI features that send customer content to an external provider by default.
- Unbounded arbitrary HTTP actions in automation.

## 7. How to choose the next feature

Score each candidate on:

1. **Switching impact** — does it remove a concrete reason a Jira team says no?
2. **Frequency** — how often does a normal team hit the gap?
3. **Workaround cost** — is the current workaround a spreadsheet, export, or manual process?
4. **Strategic fit** — does it strengthen document-first, bilingual, calm, or self-hosted?
5. **Dependency risk** — does it require a data-model or platform decision first?
6. **Effort and confidence** — can it ship in one or two sprints with tests?

Prefer small, complete vertical slices over broad half-features. A custom-field type that works in
create, edit, filter, board, detail, import, and export is better than five field types that only
render in the detail panel.

## 8. Success measures

- A Jira pilot team can import and complete a sprint without a spreadsheet.
- A second import run creates no duplicates.
- Time from sign-up to first issue stays under a few minutes.
- Search finds Japanese and English content without special instructions.
- Notification opt-out reduces email without hiding required work.
- p95 issue list and search latency stay inside the v1 budgets as fields and reports grow.
- No migration or permission regression in the security review.
