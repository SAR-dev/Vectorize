# Increment 9 — Webhooks (complete)

Status: **complete.** Project admins can subscribe URLs to project events. Delivery is signed,
retried with backoff, logged, and automatically disabled after repeated failures.

## Scope

- Per-project webhook subscriptions with name, URL, and selected events:
  `issue.created`, `issue.updated`, `comment.created`, `issue.deleted`.
- Secrets are generated once, encrypted at rest with `APP_SECRET`, and shown only at creation or
  rotation.
- Every request includes:
  - `x-vectorize-event`
  - `x-vectorize-delivery`
  - `x-vectorize-signature: sha256=<HMAC-SHA256(body)>`
- Worker delivery runs on the scheduler/worker tick and through `app webhooks:send`.
- Delivery log records pending, retrying, delivered, and dead states with response status and error.
- Retries use 1m, 5m, 15m, 60m, and 6h backoff; five failed attempts mark a delivery dead and
  disable the webhook.
- Settings UI at `/p/[key]/settings/webhooks` supports create, test, rotate, enable/disable, delete,
  and viewing recent deliveries.

## Network exception

Webhooks are the first user-configured outbound HTTP feature. They are the explicit exception to the
previous “SMTP, S3, and Atlassian only” rule. URLs must be http/https; no scripts or arbitrary
headers are accepted. Response bodies are not stored.

## Verification

- Core integration test creates a webhook, encrypts its secret, queues a delivery on issue creation,
  and verifies project-admin-only management.
- Mock E2E creates a webhook, sees the one-time secret, sends a test delivery, and sees the delivery
  log.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Webhook event filters by issue field or label.
- Custom headers and multiple secrets during rotation.
- Shared queue/lease for multi-worker delivery.
- Delivery retention and replay controls.
- SSRF egress restrictions for self-hosted deployments.
