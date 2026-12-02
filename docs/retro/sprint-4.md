# Sprint 4 — editor, comments, notifications, files (closed)

**Status:** closed on 2026-12-02. The collaboration/editor/files exit criteria are covered by tests;
the remaining polish and infrastructure items are listed as explicit follow-ups, not hidden scope.

## Shipped

- Schema and migration for `comments`, `attachments`, `entity_links`, `watchers`, and
  `notifications` (issue scope first; page columns are present and will get FKs with Sprint 5 pages).
- Comments service: list/create/edit/soft-delete, one-level reply validation, author/admin delete,
  unlimited author edit, IME-safe Cmd/Ctrl+Enter composer.
- `packages/editor`: shared Tiptap schema, `validateDoc`, `toPlainText`, Markdown conversion for
  headings/lists/code/quotes, document builder, and mention/issue/page reference extraction.
- Tiptap comment and issue-description editors with bold/italic/highlight/list/quote/code controls,
  2-second description autosave, and server-side schema validation.
- RichContent read-only rendering for comments, plus table, callout, toggle, attachment, macro,
  mention, issue-reference, page-link, and image nodes.
- Paste cleanup test: foreign HTML is reduced to schema nodes.
- File upload/download with size limits, byte sniffing, range requests, private cache headers,
  `nosniff`, CSP sandbox, UTF-8 filenames, and the attachments panel.
- Entity links from mentions/issue/page references, comment reply UI, and coalesced notification
  email worker.
- License check (`pnpm run licenses`), editor-extension skill, axe smoke tests, simulated-IME test.
- Auto-watch issue creators, assignees, and commenters; manual watch/unwatch in the detail panel.
- Notification rows written in the same transaction as comments, assignment, priority/due changes,
  and status transitions; actors never notify themselves.
- Notification bell with unread count and inbox with mark-read/mark-all.
- Comments / Activity / All tabs in the issue detail panel.
- SSE project events extended to comments and issue mutations.
- Integration tests for comment permissions, deleted comments, watchers, assignment notifications,
  unread counts, and private-issue `NOT_FOUND`.
- E2E comment flow added to the issue scenario.

## Follow-ups (moved out of the sprint)

- Slash/bubble menus and block drag handle; mention/issue/page trigger UI (reference nodes and
  extraction exist).
- ADF/Confluence-storage converters and richer Word/Docs/Confluence paste fixtures; the first
  schema-only paste test exists.
- Notification preferences UI, digest, unsubscribe, and per-event delivery settings. Coalesced
  instant email code exists but the worker is not deployed on Vercel.
- 50k-word editor latency profile.
- Durable production file storage; Vercel currently uses ephemeral `/tmp`.
- Deploying the worker/scheduled jobs outside Vercel.

See [`docs/deploy/vercel.md`](../deploy/vercel.md) for deployment verification and owner actions.

## Security notes

- Comment list/create/update/delete all resolve project access; non-members get `NOT_FOUND`.
- Comment edits are author-only; deletion allows authors or admins with `delete_any_comment`.
- Notifications are only written to issue watchers, exclude the actor, and carry no content the
  recipient cannot already view.
- SSE filters events to the session's visible projects.
