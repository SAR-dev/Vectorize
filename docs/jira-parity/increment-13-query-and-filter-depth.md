# Increment 13 — Query and filter depth (complete)

Status: **complete.** Query filters now cover custom fields, shared filters can be subscribed by
project members, and subscription delivery has hour/weekday scheduling.

## Custom-field filters

- New query field syntax: `field:<key>=<value>`.
- Values match text/number/boolean scalar values and string arrays.
- Field keys are validated against the project at query time; cross-project keys do not match.
- Example: `field:team=platform field:severity=high`.
- The existing JQL-like fields (status, type, priority, assignee, reporter, label, sprint, parent,
  epic, created, updated, due, start, resolved, key, project, is) are unchanged.

## Shared filter subscriptions

- A saved filter marked shared can be subscribed by any project member who can view the project.
- Private filters remain owner-only.
- Subscription writes still resolve project access and return `NOT_FOUND` when the filter is not
  visible.

## Delivery scheduling

- `filter_subscriptions` adds `delivery_hour` (0–23 UTC) and `delivery_weekday` (0–6, Sunday = 0).
- Daily subscriptions become due at the chosen UTC hour.
- Weekly subscriptions become due on the chosen weekday/hour.
- The List saved-filter row exposes cadence, delivery hour, and weekday controls.
- The worker still checks on its normal tick; scheduling does not require a second worker.

## Verification

- Parser test covers `field:key=value`.
- Core integration test covers subscribing to a shared filter with a custom schedule.
- Mock E2E changes a delivery hour and verifies it persists.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- `ORDER BY` in the query language.
- Field filter operators for dates/numbers and user display-label resolution.
- Per-filter timezone selection instead of UTC.
- Non-owner subscription management UI for private filters.
