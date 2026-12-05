# Increments 16–23 — Enterprise, platform, and polish (shipped surface)

Status: **shipped for the scoped surfaces below; explicitly deferred depth is listed per increment.**
This batch closes the remaining product gaps except enterprise SSO/SCIM, roadmap capacity, and
per-event digest scheduling.

## 16 — Custom roles and access defaults

- New `project_roles` and `project_role_members` tables.
- A custom role combines a fixed base role with extra action permissions.
- Project admins manage roles at `/p/[key]/settings/roles`, including member add/remove.
- Effective access is the union of direct membership, group grants, default role, permission-scheme
  overrides, and custom-role extras.
- Spaces gain `permission_scheme` and the resolver applies it through the same `can()` rules.
- Projects gain `default_security_level_id`; new issues without an explicit level inherit it.
- **Deferred:** space permission-matrix UI (core enforcement ships), custom role hierarchy/rank.

## 17 — Audit log

- New `audit_events` table and admin page at `/admin/audit`.
- Records role changes, permission-scheme updates, security-level changes, webhook create/delete/
  replay, and API-token create/revoke.
- Daily scheduler purges audit rows older than 365 days.
- **Deferred:** OIDC/SAML SSO, SCIM provisioning, data residency, and per-event audit export.

## 18 — Jira import polish

- Jira watchers now import from `/issue/{key}/watchers`.
- Import remains idempotent for issues, comments, worklogs, watchers, links, and attachments.
- **Deferred:** per-field mapping override UI, issue history, remote links, 100k-issue performance
  proof.

## 19 — Platform hardening

- API tokens now have `read` or `read_write` scope; write endpoints reject read-only tokens.
- Token settings expose the scope and show it in the token list.
- Webhook URLs reject localhost/private/link-local hosts; delivery re-checks the host.
- Webhook delivery replay resets a delivery to pending from the settings page.
- `DELETE /api/v1/attachments/{id}` soft-deletes an issue attachment with edit permission.
- **Deferred:** OAuth apps, generated SDKs, distributed webhook queue/lease, virus scanning, and
  full DNS-rebinding-resistant egress controls.

## 20 — Agile and release surfaces

- Board views can be shared with the project; list queries include own and shared views.
- New `/p/[key]/releases` release hub with version progress, release date, released state, and
  release/unrelease actions.
- **Deferred:** cross-project roadmap, capacity planning, baselines, and per-view card fields.

## 21 — Time and reporting

- Issues gain `remaining_estimate`; the shared properties panel edits it.
- New `/p/[key]/reports/time` report totals worklogs by person and issue.
- **Deferred:** auto-adjusting remaining estimate from worklogs, reopen-aware flow charts, and
  cross-project time reports.

## 22 — Query depth

- `ORDER BY <field> ASC|DESC` parsing for updated, created, priority, due, key, status, and title.
- `listIssues` honors the query order when present.
- Existing `field:key=value` custom-field filters remain.
- **Deferred:** timezone-aware filter schedules (UTC still), sidebar-pinned filters, richer
  operators.

## 23 — CSV and notifications

- CSV import now collects row-level validation errors (missing summary, unknown type/status/
  assignee, domain validation failures) and aborts the transaction with `CSV_ROWS_INVALID` plus
  `details.errors` rows.
- **Deferred:** per-event digest scheduling beyond the existing digest/off behavior and a
  downloadable CSV error report UI.

## Verification

- Core integration tests cover custom roles, role members, audit writes, default security, Jira
  watchers, and CSV error details.
- Mock E2E covers the audit page, custom-role creation, releases, and time report.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.
