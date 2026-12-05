# Explicitly deferred work

This is the consolidated list of work that is intentionally not shipped. It is the source of truth
for scope boundaries after Increments 1–23. `docs/limitations.md` describes current behavior;
`docs/future-features.md` and `docs/jira-parity/gap-analysis.md` describe the longer backlog.

## Release hardening and pilot

The product surface is shipped, but the following release-engineering work is still outstanding:

- Complete the i18n audit: no hard-coded UI strings, ICU plurals, catalog parity in CI.
- Finish the responsive/axe WCAG 2.2 AA pass and reduced-motion check on key pages.
- Run k6 and `EXPLAIN` checks against the list/board/detail/search/move budgets.
- Profile the 50k-word editor and 100k-row list; fix p95 regressions.
- Run the full Japanese E2E pass: search, editor/IME, email subjects, filenames.
- Finish en/ja user and admin documentation.
- Rehearse backup/restore and migrations on a copy of the large seed.
- Run the final security baseline: authz everywhere, CSRF/origin, CSP/referrer, file headers, rate
  limits, secret scan.
- Create the release-check workflow and run the demo/retro/graph refresh.
- Run a 2–3 team pilot with bug-fix buffers.
- Publish multi-arch images, changelog, SBOM/image scan, and the v1.0 release artifact.
- Rehearse upgrade/rollback on the release image and finalize README/CONTRIBUTING/SECURITY/templates.

## Enterprise identity and governance

- OIDC and SAML single sign-on.
- SCIM user/group provisioning and deprovisioning.
- Data-residency controls and tenant isolation.
- Audit export, SIEM streaming, and per-event audit retention policies.
- Custom role hierarchy/rank and role inheritance.
- Space permission-scheme settings UI. The scheme is enforced in core; the matrix UI is project-only.

## Notifications and scheduled delivery

- Per-event digest schedules. Email digests still use the fixed 12-hour worker window.
- Per-filter timezone selection. Filter subscriptions use UTC hour/weekday.
- Sidebar-pinned filters and full schedule management outside the List saved-filter row.
- Notification mention trigger menus and complete editor reference pickers.

## Jira import

- Per-field mapping override UI with preview and downloadable unmapped-field report.
- Jira issue history, remote links, voters, and comment edits/deletes.
- Worklog edits/deletes and attachment version replacement.
- True mid-run resume from the same run id. `--resume` currently starts a new idempotent pass.
- Jira custom-field types that are not text/select/number/date/checkbox/multi-select/user.
- 100,000-issue performance and memory proof.
- Jira Server/Data Center import. Cloud REST only.

## Platform, API, and webhooks

- OAuth applications and delegated authorization.
- Generated client SDKs and YAML OpenAPI output.
- Distributed rate limiting by token scope.
- Distributed webhook delivery queue/lease. Multiple workers can duplicate delivery.
- Full DNS-rebinding-resistant webhook egress controls and allowlists.
- Webhook retention policies, replay-all, and custom delivery headers.
- Virus scanning for uploads.
- Attachment versioning and large/resumable uploads.

## Agile, roadmap, and reporting

- Cross-project roadmap and portfolio views.
- Capacity planning, baselines, and dependency-aware scheduling.
- Shared/reorderable board views and per-view card-field selection.
- Column-to-status mapping and epic swimlanes beyond the current default.
- Reopen-aware created/resolved charts and richer cross-project reports.
- Automatic remaining-estimate adjustment from worklogs. Remaining estimate is manual.
- Release hub is project-scoped; cross-project release trains are not implemented.

## Query and filters

- Full JQL compatibility and clearer query discoverability.
- `ORDER BY` currently supports updated, created, priority, due, key, status, and title only.
- Richer field operators for dates, numbers, and user labels.
- Non-owner/private filter subscription management UI.

## CSV and data operations

- Downloadable row-level CSV error report UI. The API error payload now includes row details.
- Partial/row-by-row CSV import. Import remains all-or-nothing.
- Bulk issue import from Jira beyond the CLI importer.

## Knowledge and editor

- Page diff view, inline/anchored page comments, per-space templates, and Markdown import.
- Full Confluence macro parity beyond the supported callout/expand/code macros.
- Page restriction import and retention jobs for pages/comments/attachments.
- Real-time multiplayer editing (Yjs) before the Yjs ADR is accepted.

## Operations

- S3 storage driver and multi-replica shared storage.
- High availability, horizontal web scaling, and durable job queues.
- SBOM, image signing, and vulnerability scanning in the release workflow.
- Automated off-host backups and retention.
- OIDC/SCIM enterprise deployment runbooks.

## AI

- AI summaries, semantic search, and embedding pipelines. These require a separate privacy ADR and
  are opt-in only; no default external model calls are allowed.
