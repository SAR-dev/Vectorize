# Known limitations

This document records current product, deployment, and importer limitations. It is deliberately
explicit so operators do not discover them during a pilot. The consolidated deferred backlog is
[`deferred.md`](deferred.md).

## Product / v1 scope

- The Jira Cloud importer is CLI-first with an admin config builder. Supported custom fields,
  worklogs, and watchers import; voters, issue history, comment edits, remote links, and unsupported
  field types do not. Status mapping does not recreate Jira transitions. Mid-run resume starts a new
  idempotent pass; the 100k-issue proof remains a follow-up.
- Worklogs do not adjust a remaining estimate automatically; estimate units can be points or hours.
  The project time report is available at `/p/[key]/reports/time`; cross-project time reports are
  not.
- Board default swimlanes support assignee, priority, and epic. Saved views store swimlane, hidden
  columns, and an optional project-shared flag; views cannot be reordered yet.
- Saved-filter subscriptions send a digest with up to 10 issues. Shared filters can be subscribed by
  project members; per-filter timezones are not implemented (UTC hour/weekday only).
- CSV import is all-or-nothing. Invalid rows abort with `CSV_ROWS_INVALID` and row-level details in
  the API error payload, but there is no downloadable error-report UI or partial import mode. Unknown
  select or user labels are skipped.
- Custom fields and custom issue types work in project settings, issue create, issue detail, list
  columns, text search, and `field:key=value` query filters. Jira custom-field import mapping is
  supported for common field types; per-field override UI and seed fixtures remain deferred. When a project has required fields, the List quick-add row is replaced
  by the full create dialog. Spec:
  [`jira-parity/increment-2-custom-fields-and-issue-types.md`](jira-parity/increment-2-custom-fields-and-issue-types.md).
- Email digests use a fixed 12-hour window on the worker tick, not per-event daily/weekly schedules.
  Unsubscribe links disable all email events at once.
- No per-space templates, inline/anchored comments, page diff, Markdown import, or shared saved
  filters. These are approved cut-line items.
- Page comments are page-level only; inline anchors are not imported or created.
- Mention and reference chips have schema/extraction support, but the editor trigger menus are not
  complete.
- Attachment thumbnails and previews cover images, PDF, video, audio, and text/JSON/code up to 1 MB.
  Office documents and archives download instead of rendering in the app.
- No virus scanning for uploads.
- The timeline/Gantt is primarily a desktop view.
- Drag-to-link dependency creation from a timeline bar is a v1 non-goal; create links from the issue
  detail panel instead.
- Native date inputs follow the browser locale; read dates use the app locale.
- Search caps the ranking candidate set to the 5,000 most recently updated matches for latency.
- Search does not stem English; prefix matching is intentional.
- One-character CJK queries use the title-contains path only.
- Opening an issue full page from List restores the query and selected issue. Board, Backlog, and
  Timeline restore the selected issue but not their quick-filter state, which is not URL-backed yet.
- Parent/Epic is displayed as a link but cannot be changed from the issue panel yet; reporter is
  read-only.

## Confluence importer

- Execution is CLI-first. The admin UI provides run history, progress, cancel, mapping config, and
  placeholder merge; it does not yet run Connect/Discover/Commit from the browser.
- Internal page/issue links are retained as placeholders; they are not fully resolved into local
  `entity_links` targets yet.
- Page labels are imported into `pages.tags`; labels on comments and attachments are not.
- Page restrictions are not imported and are not yet fully counted in the report.
- Macro support is limited to info/note/warning/tip, expand, and code. Other macros become named
  placeholders.
- Version history imports at most the 50 most recent versions per page.
- Edited source comments and attachments are skipped rather than updated; new rows are imported.
- Reruns do not apply changed Confluence parent/space moves for existing pages.
- Version titles use the current page title, not historical titles; imported version numbers share the
  internal version sequence.
- A failed/cancelled run can be resumed from external-ID checkpoints; it does not restart from the
  exact page cursor.
- Attachment uploaders are recorded as the importer owner until source-author metadata is wired.
- No real-tenant 10k-page drill has been run; the gated benchmark covers 1,000 pages.
- A `dry_run` and commit use the same mapping code, but the UI does not yet expose the full
  four-step flow.
- Imported spaces are private (`default_role = null`) because restrictions are not imported. A
  source key that already exists as a manual or other imported space is skipped with a warning.
- Confluence page/mention links are skipped by entity-link sync until external IDs are resolved to
  local UUIDs; the content still renders.

## Storage / files

- S3 is configured in the environment schema but the S3 driver is not implemented. Production uses
  the local filesystem driver.
- Vercel local storage under `/tmp` is ephemeral and per-instance. Uploads are demo-only there.
- Docker single-host local storage is durable only inside the mounted volume. Multiple web replicas
  require S3 or a shared filesystem.
- Space ZIP export skips attachments whose stored file is missing.
- Upload size is capped by `MAX_UPLOAD_MB`; on Vercel the platform request-body limit can be lower.
- Orphan cleanup only removes unreferenced files for the local driver.
- The nightly purge hard-deletes issues older than 30 days. Pages, comments, and attachments do not
  yet have an automatic retention job.

## Vercel deployment

- Production should use `MAIL_DEV_LOG=false`. The demo deployment currently sets
  `ALLOW_INSECURE_MAIL_LOG=true` so sign-in links are logged; anyone with log access can sign in.
  Remove it after configuring SMTP.
- The worker/scheduler is not deployed to Vercel; email coalescing, trash purge, rank rebalance,
  sprint snapshots, search reindex, and orphan cleanup do not run automatically.
- SSE uses a long-lived PostgreSQL `LISTEN` connection inside a serverless function. It reconnects
  but is not a guaranteed realtime channel at scale.
- Serverless duration and request-body limits apply; imports/reindexes belong in the worker.
- Neon backups, retention, pooling, and connection limits are owner-managed.
- No analytics or external observability backend.

## Docker deployment

- Published images are `linux/amd64` only.
- The worker image is larger than the web image and runs as root; hardening is a follow-up.
- The scheduler must be a singleton. Multiple schedulers duplicate maintenance jobs.
- The scheduler runs maintenance at 03:00 UTC, not in `INSTANCE_TIMEZONE`.
- The Compose stack is single-host; there is no HA, failover, or horizontal web scaling.
- TLS is provided by Caddy in the example; operators using another proxy must supply it.
- Backups are manual (`docker/backup.sh`); no built-in retention or off-host copy.
- No SBOM, image signing, or vulnerability scan in the release workflow yet.

## Operations / security follow-ups

- Real SMTP, durable storage, a deployed worker, SSE scaling, and Neon backup verification remain
  production owner actions.
- Import credentials are encrypted and deleted after runs, but long-running imports rely on the
  worker host being trusted.
- Placeholder merge is transactional; large merges have not been load-tested.
- The rank append bug was fixed with a large step; extreme reorder workloads should still be
  rebalanced periodically.
- Viewer read-only mode is complete for the issue list and detail panel; board drag handles and
  backlog sprint controls still render for viewers and rely on server authorization.
- Admin pages are English-only; the admin namespace is not yet translated to Japanese.
- Search ranks the newest 1,000–5,000 candidates before final ranking; older exact matches outside
  that window may not appear.
- Notification history and unread counts are filtered against current project/space access on each
  read.
- Email preferences marked `digest` are delivered by the 12-hour digest pass rather than a true
  per-event daily window. Per-event digest scheduling remains a follow-up.
- CSV import aborts on invalid rows and returns row-level details in the error payload; a downloadable
  CSV error report UI is still a follow-up.
- Two-factor authentication is TOTP-only; there are no recovery codes or admin reset flow yet.
  Losing the authenticator device requires a database-level `totp_secret` reset.
- User onboarding is invite-only with manual revoke; there is no bulk invite, resend action, or
  admin deactivate/reactivate UI yet.
- The PWA installs and opens standalone with an offline fallback, but issues/pages are not cached for
  offline use. Service workers require HTTPS outside localhost.
- Board and backlog load 100 issues per page with a Load more control; large projects take several
  clicks. Timeline loads all issue rows and window-renders above 200 rows; the 500-bar large-seed
  benchmark is still open.
- Components and versions are single-value per issue; Jira-style multi-component and multi-version
  selection is not implemented.
- Board configuration covers WIP limits, hidden columns, epic/assignee/priority swimlanes, and
  personal/shared saved views. Reordering views, column-to-status mapping, and card-field selection
  per view are not implemented. The release hub is project-scoped; roadmap/capacity are not.
- Saved filters can be shared within a project and subscribed by project members. Sidebar pinning,
  `ORDER BY` parsing, and timezone-aware schedules are not implemented.
- Group access is instance-admin created, has no nested groups or bulk membership editing, and grants
  a single viewer/editor/admin role per resource. Project admins can grant existing groups but cannot
  create groups.
- The public API supports project/issue reads, issue create/update, comments, transitions, project
  metadata, attachments, bulk operations, and idempotency keys for issue/comment creates. There are
  no attachment deletion, OAuth apps, scoped API keys, or generated client SDKs.
- API rate limits are DB-backed per user (120 reads / 60 writes per minute), not per token scope.
- Webhook delivery is not leased across multiple workers, so duplicate delivery is possible; OAuth
  apps, generated SDKs, and virus scanning are not implemented.
- Webhooks have no SSRF egress restrictions beyond http/https validation, no retention policy, and
  no replay UI. Multi-worker delivery is not leased, so delivery can duplicate if multiple workers
  run concurrently.
- Dashboard widgets cannot be reordered or filtered; board views cannot be shared.
- Automation supports issue-created, status-changed, and comment-added triggers. Status and comment
  triggers do not run status actions, to avoid loops; there are no scheduled or field-change triggers,
  nested condition groups, webhook actions, or retention controls on run history.
- Custom-field conditions compare stringified values; multi-select arrays use membership but user and
  date values are not resolved to display labels in the condition summary.
- Permission schemes use the fixed viewer/editor/admin roles. Admins always keep admin actions, and
  space permission schemes are not implemented.
- Issue security is per-project and optional. Issues without a level stay visible to all project
  members; there is no default security scheme, bulk assignment, field-level security, or automatic
  reporter/assignee access. Project admins and instance admins bypass levels.
- The dashboard is a read-only project rollup; there are no gadgets, saved layouts, or per-user
  filters.
- The home page calls issue/page queries per project/space, which is expensive on large workspaces.
- Uploads are parsed before the size limit is checked; a reverse proxy body limit is required.
- Page version history transfers every full body eagerly and is not paginated.
- The worker is interval/scheduler-based; there is no durable job queue.
- Migration 0004 created unique indexes inside the migration transaction. On a large production
  table, preflight duplicates and plan a maintenance window; new indexes should use
  `CREATE INDEX CONCURRENTLY` outside the Drizzle transaction.
- Board/backlog/timeline loading still uses text placeholders rather than skeleton rows; the page
  shell is layout-stable but not fully skeletonized.
- Custom dialogs and the issue side panel still rely on app-level Escape handling rather than the
  Radix focus-trap primitives for every overlay.
