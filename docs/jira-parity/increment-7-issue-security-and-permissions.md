# Increment 7 — Issue security and permission schemes (complete)

Status: **complete.** Projects now have a configurable viewer/editor permission matrix, issue
security levels with visibility enforcement, a project access-review page, and per-project group
grants.

## Permission schemes

- `projects.permission_scheme` stores explicit `action → roles` overrides.
- Project admins edit the matrix at `/p/[key]/settings/permissions`.
- Viewer and editor columns can be toggled per action; admins always retain every admin action.
- Actions without an override keep the existing defaults:
  - Viewer: view.
  - Editor: view, create/edit/move/delete content, comment, delete own comment, log time.
  - Admin: all admin actions.
- Every authorization path that resolves a project context automatically receives the scheme.

## Issue security levels

- New tables: `issue_security_levels` and `issue_security_members`.
- `issues.security_level_id` is nullable; an issue without a level keeps normal project visibility.
- A level can include users and groups.
- Project admins manage levels and members at `/p/[key]/settings/security`.
- Visibility rules:
  - Instance admins and project admins always see the issue.
  - Otherwise the user must be a direct member or a member of a granted group.
  - Issues with no level remain visible to every project member.
- `set_issue_security` is admin-only by default and is enforced by `updateIssue`. The issue
  properties panel shows a security-level selector when levels exist.
- Filtering is applied to issue lists, issue detail, search, comments, worklogs, transitions,
  updates, parents/children in the detail payload, notifications, and the read-only API.

## Access review and group grants

- `/p/[key]/settings/access` lists direct members, default access, and project group grants.
- Project admins can grant a viewer/editor/admin role to an existing group and remove the grant.
- Existing group membership and role resolution continue to use the highest role.

## Verification

- Core integration tests cover permission overrides, admin-only scheme changes, security-level
  membership, hidden detail/list/search results, and project group-grant authz.
- Mock E2E covers the permission matrix save flow, security-level creation, and the access-review
  page.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Custom named project roles; the matrix uses the fixed viewer/editor/admin roles.
- Permission schemes for spaces.
- Default issue-security schemes and bulk assignment.
- Per-level permissions beyond visibility.
- Field-level security and security-aware attachment previews outside the issue-detail check.
