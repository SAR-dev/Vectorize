# Increment 10 — API hardening and attachments (complete)

Status: **complete.** The write API now supports idempotency keys, DB-backed rate limiting,
attachments, and bulk issue operations.

## Idempotency

- `POST /api/v1/issues` and `POST /api/v1/issues/{key}/comments` accept `Idempotency-Key`.
- Keys are scoped by user, method, and path and stored with the successful response.
- A replay returns the original status/body with `idempotent-replayed: true`.
- The first request wins; concurrent duplicates leave the existing response untouched.

## Rate limiting

- API limits now use the Postgres `rate_limits` table instead of process memory.
- Reads allow 120 requests/minute and writes 60/minute per user.
- Responses include `x-ratelimit-limit`, `x-ratelimit-remaining`, and `x-ratelimit-reset`;
  exceeded limits return `429` with `retry-after`.

## Attachments

- `GET /api/v1/issues/{key}/attachments` lists issue attachments.
- `POST /api/v1/issues/{key}/attachments` accepts multipart `file`, enforces `MAX_UPLOAD_MB`,
  detects MIME, stores bytes through the configured storage driver, and writes the attachment row.
- `GET /api/v1/attachments/{id}` streams issue attachments with the project/security checks from the
  issue detail path.

## Bulk operations

- `POST /api/v1/issues/bulk` updates up to 200 issue keys in one project.
- Supported actions: status/statusId, assignee email, priority, sprint, or delete.
- All keys resolve through normal issue visibility first; mixed-project requests are rejected.

## Verification

- Mock E2E covers attachment upload/download, idempotent create replay, and bulk update.
- Core integration tests continue to cover the underlying mutations and authorization.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Idempotency for transitions and bulk operations.
- Attachment deletion and virus scanning.
- Resumable/multipart uploads for large files.
- Rate-limit buckets by token instead of user.
- API keys with narrower scopes.
