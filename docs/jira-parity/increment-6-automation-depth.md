# Increment 6 — Automation depth (complete)

Status: **complete.** Automation now supports creation, status-change, and comment triggers, compound
conditions, preview, and an execution audit trail.

## Triggers

| Trigger | Runs when | Status actions |
|---|---|---|
| Issue created | `createIssue` commits | Supported |
| Status changed | A transition succeeds through the board or issue transition API | Skipped to prevent loops |
| Comment added | A comment is created | Skipped to prevent surprising workflow moves |

Status and comment triggers apply assignment, priority, and notify actions. The rule editor explains
the trigger, and skipped status actions are recorded in the audit log.

## Conditions

- Match **all** or **any** conditions in one rule.
- Up to 20 conditions per rule.
- Condition types:
  - Issue type
  - Priority
  - Label
  - Component
  - Sprint
  - Status
  - Custom field (string, number, boolean, or string-array comparison)
- Conditions are evaluated against the issue state at trigger time. Creation rules use the initial
  issue values; status rules use the post-transition status.
- Legacy issue-type/priority columns are retained for compatibility and backfilled into the
  conditions JSON by migration `0018`.

## Preview and audit

- **Test rules** selects an existing issue and trigger and shows which enabled rules match, their
  planned assignment/priority/status/notification, and why a rule was skipped.
- Preview is read-only.
- `automation_rule_runs` records applied and skipped rules with project, optional issue, trigger,
  reason, and action details. The settings page shows the 20 most recent runs.
- Runs are written inside the same transaction as the issue mutation.

## Actions

- Assign to reporter or a project member.
- Set priority.
- Move to a reachable status (creation trigger only).
- Notify a project member in-app.

No scripting runtime, external HTTP call, or arbitrary expression is executed. Webhook actions
remain a follow-up that needs an outbound-network exception.

## Verification

- Core integration tests cover comment and status triggers, compound `any` conditions, preview,
  audit runs, custom-field option loading, and authz.
- Mock E2E covers the automation settings page and creation-time execution.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Comment and webhook actions.
- Scheduled and field-change triggers.
- OR/AND groups nested more than one level.
- Per-rule execution statistics and retention controls.
- Automation import/export and Jira automation migration mapping.
