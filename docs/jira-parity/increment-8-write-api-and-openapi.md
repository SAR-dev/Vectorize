# Increment 8 — Write API and OpenAPI (complete)

Status: **complete.** Personal bearer tokens now drive read and write REST endpoints with stable
error envelopes, rate-limit headers, project metadata, and an OpenAPI 3.0 document.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/projects` | Visible projects |
| GET | `/api/v1/projects/{key}` | Project metadata: statuses, issue types, labels, members, fields, security levels |
| GET | `/api/v1/issues?project=KEY` | List issues with `q`, `limit`, and cursor |
| POST | `/api/v1/issues` | Create an issue |
| GET | `/api/v1/issues/{key}` | Issue detail |
| PATCH | `/api/v1/issues/{key}` | Update summary, description, priority, assignee, dates, estimate, labels, custom fields, security level |
| GET | `/api/v1/issues/{key}/comments` | List comments |
| POST | `/api/v1/issues/{key}/comments` | Add a comment |
| POST | `/api/v1/issues/{key}/transitions` | Move to a status by name or id |
| GET | `/api/v1/openapi` | OpenAPI 3.0 JSON document |

## Write behavior

- Bearer tokens inherit the owning user's project permissions, group grants, permission-scheme
  overrides, and issue-security visibility.
- Create accepts project key, summary, description text, base type or project issue-type key/name,
  priority, status name, assignee email, estimate, dates, parent issue key, label names, and custom
  field values keyed by field key.
- Update uses the same field names. `version` is optional; when omitted the current version is read
  first. Labels must already exist; unknown labels return `LABEL_NOT_FOUND`.
- Description text is converted to the editor document format; comments are plain text.
- Transitions validate the project workflow, including `require assignee` and `require comment`
  rules when a transition comment is supplied.
- Writes run through the same core transactions, automation, notifications, events, and SSE
  publishes as the web UI.

## Errors and limits

- Errors use a stable envelope:
  ```json
  { "error": { "code": "NOT_FOUND", "message": "Issue not found", "reason": "..." } }
  ```
- Codes: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`,
  `INTERNAL`.
- Rate limits are in-memory per user: 120 requests/minute for reads and 60/minute for writes.
  Responses include `x-ratelimit-limit`, `x-ratelimit-remaining`, and `x-ratelimit-reset`; `429`
  adds `retry-after`.
- The limit is per process. A multi-instance deployment needs a shared limiter; this is recorded as
  a production follow-up.

## OpenAPI

- `GET /api/v1/openapi` returns an OpenAPI 3.0 document with bearer auth, schemas, errors, and all
  shipped endpoints.
- The token settings page links to the document.

## Verification

- Mock E2E creates a token, fetches OpenAPI, creates an issue, updates it, comments, transitions it,
  reads project metadata, checks unauthorized access, and checks a stable `NOT_FOUND` envelope.
- Core integration tests continue to cover the underlying create/update/comment/transition and
  authorization behavior.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Webhooks and signed delivery.
- Idempotency keys for retried writes.
- Shared/distributed rate limiting.
- YAML output and generated client SDKs.
- Attachment upload/download endpoints.
- Bulk issue operations and JQL-compatible filtering.
