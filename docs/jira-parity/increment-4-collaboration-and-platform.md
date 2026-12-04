# Increment 4 — Collaboration and platform (complete)

Status: **complete.** Notification digests and unsubscribe, a cross-project dashboard, group-based
access grants, and a read-only public REST API with personal tokens are implemented and verified.
Write APIs, webhooks, and issue-level security remain explicit follow-ups.

## 1. Notification completion

- The worker now sends a notification digest for rows that stay unemailed for 12 hours. This makes
  the existing `digest` email preference effective instead of leaving rows pending forever.
- Every instant and digest email includes a signed one-click unsubscribe link.
- `/api/unsubscribe?token=…` verifies an HMAC token and sets every notification event to
  `email: "off"`. The link works without a session, and the user can re-enable email in
  **Settings → Profile**.
- Mention notifications already flow through the existing preference mapping
  (`issue_mentioned`, `page_mentioned`, `comment_mentioned`) and now inherit digest and unsubscribe
  behavior.
- Digest and unsubscribe templates are English/Japanese aware, matching the rest of the worker
  email.

## 2. Cross-project dashboard

- `/dashboards` is a first-class navigation destination.
- It lists every visible project with key, name, open-issue count, and last activity, and totals the
  open issues across the workspace.
- Visibility follows the same project access rules as the project list, including group grants.
- Project links open the project Summary; the page is intentionally read-only and uses existing
  report data rather than a new gadget system.

## 3. Groups and access grants

- New tables: `groups`, `group_members`, and `group_resource_roles`.
- Instance admins manage groups at `/admin/groups`: create a group, add members by email, grant a
  viewer/editor/admin role on a project or space, and remove members or grants.
- Project and space resolution now collects group roles alongside direct memberships. The highest
  role wins, so a group grant can provide access without a direct membership.
- Project and space list visibility includes resources reachable only through a group.
- Group management is instance-admin-only and instance admins retain access to every resource.
- Authorization checks continue to return `NOT_FOUND` for missing or unauthorized resources.

## 4. Read-only public API and tokens

- New `api_tokens` table stores only a SHA-256 hash of each token, plus name, last-used time, and
  revocation time.
- Users create and revoke personal tokens in **Settings → Profile → API tokens**. The raw `vz_…`
  token is shown once.
- Bearer tokens authenticate three read-only endpoints:
  - `GET /api/v1/projects` — visible projects.
  - `GET /api/v1/issues?project=KEY&q=…&limit=…` — project issues with pagination metadata.
  - `GET /api/v1/issues/KEY` — issue detail, including labels and custom-field values.
- Tokens are rejected when revoked, when the user is inactive, or when the user is a placeholder.
- The API is read-only. There are no write endpoints, webhooks, OAuth apps, or OpenAPI document yet.

## Verification

- Core: group grant visibility and authz, API token create/list/resolve/revoke, and unsubscribe token
  signing and preference reset.
- Worker: digest and unsubscribe changes are typechecked; the mock E2E does not send SMTP mail.
- Mock E2E: dashboard totals and project link, group creation, token creation, and an authenticated
  `/api/v1/projects` request.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, `pnpm boundaries`.

## Follow-ups

- Write API endpoints, OpenAPI generation, and webhooks. Webhooks need an explicit exception to the
  current "no runtime network calls beyond SMTP, S3, and Atlassian" rule.
- Issue-level security and permission schemes; group grants are currently all-or-nothing per
  project/space role.
- Per-project group management for project admins, nested groups, and bulk membership editing.
- Rich dashboard gadgets, saved dashboard layouts, and per-user dashboard filters.
- A true daily/weekly digest schedule per event instead of the fixed 12-hour notification window.
- Automation rules (assign/transition/notify) were not part of this increment and remain the next
  platform slice.
