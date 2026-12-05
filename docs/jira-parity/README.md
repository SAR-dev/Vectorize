# Jira parity program

Status: **Increments 1–23 shipped for their scoped surfaces.** Detailed gaps, priorities, and
implementation logs live in [`gap-analysis.md`](gap-analysis.md). Deferred depth is consolidated in
[`../deferred.md`](../deferred.md).

## Increment status

| Increment | Scope | Status | Spec |
|---|---|---|---|
| 1 | Flow finish and UI foundation | Complete | [`acceptance-criteria.md`](acceptance-criteria.md) |
| 2 | Custom fields and issue types | Complete for the product surface | [`increment-2-custom-fields-and-issue-types.md`](increment-2-custom-fields-and-issue-types.md) |
| 3 | Worklogs, swimlanes, reports, subscriptions, CSV | Complete | [`increment-3-functional-depth.md`](increment-3-functional-depth.md) |
| 4 | Notifications, dashboard, groups, read API | Complete | [`increment-4-collaboration-and-platform.md`](increment-4-collaboration-and-platform.md) |
| 5 | Creation automation | Complete | [`increment-5-automation.md`](increment-5-automation.md) |
| 6 | Status/comment triggers, compound conditions, preview, audit | Complete | [`increment-6-automation-depth.md`](increment-6-automation-depth.md) |
| 7 | Issue security and permission matrix | Complete | [`increment-7-issue-security-and-permissions.md`](increment-7-issue-security-and-permissions.md) |
| 8 | Write API and OpenAPI | Complete | [`increment-8-write-api-and-openapi.md`](increment-8-write-api-and-openapi.md) |
| 9 | Webhooks | Complete | [`increment-9-webhooks.md`](increment-9-webhooks.md) |
| 10 | API hardening and attachments | Complete | [`increment-10-api-hardening-and-attachments.md`](increment-10-api-hardening-and-attachments.md) |
| 11 | Dashboard gadgets | Complete | [`increment-11-dashboard-gadgets.md`](increment-11-dashboard-gadgets.md) |
| 12 | Epic swimlanes and agile reporting | Complete | [`increment-12-agile-and-reporting-depth.md`](increment-12-agile-and-reporting-depth.md) |
| 13 | Custom-field queries and filter scheduling | Complete | [`increment-13-query-and-filter-depth.md`](increment-13-query-and-filter-depth.md) |
| 14 | Jira Cloud importer | Complete for the CLI-first surface | [`increment-14-jira-cloud-importer.md`](increment-14-jira-cloud-importer.md) |
| 15 | Jira custom fields, worklogs, cancellation, admin config | Complete | [`increment-15-jira-import-completion.md`](increment-15-jira-import-completion.md) |
| 16 | Custom roles, default security, space scheme enforcement | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 17 | Audit log | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 18 | Jira watchers and import polish | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 19 | Scoped tokens, webhook replay/SSRF, attachment delete | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 20 | Shared board views and release hub | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 21 | Remaining estimate and time report | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 22 | `ORDER BY` query support | Complete for the shipped surface | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |
| 23 | CSV row-level errors; notification polish | Partial — per-event digest schedules deferred | [`increment-16-23-enterprise-and-polish.md`](increment-16-23-enterprise-and-polish.md) |

## Remaining program work

- Enterprise SSO/SAML, SCIM, data residency.
- Per-event digest schedules.
- Per-field Jira mapping UI, issue history/remote links, 100k-issue proof.
- Space permission-scheme settings UI.
- Roadmap capacity/baselines, OAuth apps, SDKs, distributed webhook delivery, virus scanning.
- AI assistance after a privacy ADR.

The authoritative deferred list is [`../deferred.md`](../deferred.md).
