# Sprint 4 — editor, comments, notifications, files (in progress)

**Status:** first collaboration slice is working. The rich-text editor and file storage are still
open, so this is not a complete Sprint 4.

## Shipped

- Schema and migration for `comments`, `attachments`, `entity_links`, `watchers`, and
  `notifications` (issue scope first; page columns are present and will get FKs with Sprint 5 pages).
- Comments service: list/create/edit/soft-delete, one-level reply validation, author/admin delete,
  unlimited author edit, IME-safe Cmd/Ctrl+Enter composer.
- `packages/editor`: shared Tiptap schema, `validateDoc`, `toPlainText`, Markdown conversion for
  headings/lists/code/quotes, document builder, and mention/issue/page reference extraction.
- Tiptap comment composer with bold/italic/highlight/list/quote/code controls and server-side schema
  validation.
- Auto-watch issue creators, assignees, and commenters; manual watch/unwatch in the detail panel.
- Notification rows written in the same transaction as comments, assignment, priority/due changes,
  and status transitions; actors never notify themselves.
- Notification bell with unread count and inbox with mark-read/mark-all.
- Comments / Activity / All tabs in the issue detail panel.
- SSE project events extended to comments and issue mutations.
- Integration tests for comment permissions, deleted comments, watchers, assignment notifications,
  unread counts, and private-issue `NOT_FOUND`.
- E2E comment flow added to the issue scenario.

## Still open

- Tiptap slash/bubble menus, paste cleanup, mention/issue/page triggers, table/image/toggle/callout
  nodes, ADF/storage converters, and the simulated-IME Playwright suite.
- The comment composer uses the shared schema, but the issue description still uses the textarea
  until the autosave/editor slice lands.
- File upload/download, MIME sniffing, storage keys, range requests, Japanese filenames, and the
  `attachments` UI.
- Email coalescing (60 s), EN/JA templates, digest, preferences, and unsubscribe.
- `entity_links` extraction from comment/editor content.
- Comment reply UI (the service validates one level; the composer currently creates top-level
  comments only).
- Notification preferences, digest, and email delivery.
- `editor-extension` skill/license check and the design/axe review.
- Sprint 4 demo/security/graph closeout.

## Security notes

- Comment list/create/update/delete all resolve project access; non-members get `NOT_FOUND`.
- Comment edits are author-only; deletion allows authors or admins with `delete_any_comment`.
- Notifications are only written to issue watchers, exclude the actor, and carry no content the
  recipient cannot already view.
- SSE filters events to the session's visible projects.
