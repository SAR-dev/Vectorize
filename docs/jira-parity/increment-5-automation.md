# Increment 5 — Creation automation (complete)

Status: **complete.** Project admins can define safe rules that run when an issue is created.
Rules can assign, set priority, move to a reachable status, and notify a project member.

## Scope

- Trigger: **issue created** only. Rules run once inside the issue creation transaction.
- Conditions:
  - Issue type (any, or one project issue type).
  - Priority (any, or one priority).
- Actions in one rule:
  - Assign to the reporter or a specific project member.
  - Set priority.
  - Move to a project status.
  - Notify a project member in-app.
- Rules are ordered by creation time and can be enabled or disabled from project settings.
- At least one action is required. A rule cannot assign to the reporter and a specific member at
  the same time.

## Execution rules

- Only enabled rules for the issue's project run.
- Conditions are evaluated against the issue's initial type and priority.
- Assignment and priority are applied before a status action so `require assignee` transitions work.
- A status action runs only when a transition exists from the current status, any-status
  transitions included. A transition that requires a comment is skipped because creation has no
  comment. An unreachable status is skipped rather than failing issue creation.
- Automation writes the final assignee, priority, status, and `resolvedAt` directly on the inserted
  row, so there is no recursive status-change trigger or duplicate event.
- The `issue_created` event payload records the final status and the applied rule IDs.
- Automation notifications use the `automation_notified` type and respect the recipient's project
  access and notification preferences.
- No external network call, script, or arbitrary expression is executed.

## UI

- `/p/[key]/settings/automation` is available from the project settings navigation.
- Instance/project admins can create rules, enable/disable them, and delete them.
- The page lists each rule's condition and action summary.
- English and Japanese catalogs cover the new surface.

## Authorization

- Reading or changing rules requires the project `manage_automation` action, which is admin-only.
- Non-admin project members receive `FORBIDDEN`; users without project access receive `NOT_FOUND`.
- Assignment and notification targets must be active users who can view the project.

## Verification

- Core integration tests cover admin-only create/update/delete, list, conditional execution,
  assignment, priority, status movement, notifications, and the creation event payload.
- Mock E2E covers creating a rule and confirming it changes a newly created issue.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Status-change, comment, and scheduled triggers.
- Multiple independent conditions and actions per rule with AND/OR groups.
- Label, component, sprint, and custom-field conditions.
- Comment and webhook actions; webhooks need an explicit outbound-network exception.
- Rule audit history, test/preview mode, and per-rule execution counts.
- Automation import/export and Jira automation migration mapping.
