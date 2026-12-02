# Sprint 5 — spaces, pages, and the wiki half (closed)

**Status:** closed on 2026-12-02. Space/page behavior, page versions, trash, comments, and export
are covered by integration and E2E tests. Cut-line items remain cut-line.

## Shipped

- `spaces`, `pages`, and `page_versions` schema, forward-only migration, and page/comment/attachment
  foreign keys.
- Spaces: create/list/get, default access, space home, settings, member roles, archive/unarchive,
  last-admin protection, and archived spaces are read-only.
- Page tree: create, rename, reorder, indent/outdent, drag reparent, cycle prevention, and
  cross-space subtree moves with permission checks on both spaces.
- Page editor: inline title, 2-second autosave, version-conflict banner with Overwrite/Reload,
  reading-width toggle, and Japanese content.
- Versions: snapshots after 5 minutes idle, on page leave, and before restore; history, read-only
  preview, and restore-as-new-version.
- Trash: soft-deleted page subtrees, admin restore with descendant order preserved, and permanent
  delete of the whole subtree.
- Built-in templates: Blank, Meeting notes, Decision record, Project brief.
- Right rail: heading outline, access-filtered backlinks, page comments with one-level replies and
  resolve/unresolve, and attachments.
- Page attachments: upload, list, and access-checked download using the existing file pipeline.
- Page watch/unwatch; page creators auto-watch. Page edits create in-app notifications on snapshot
  and never instant email.
- Export: single-page Markdown, space ZIP with `manifest.json` and attachments, and a print
  stylesheet for PDF.
- Notification inbox links page notifications to the page.
- E2E coverage of space creation, page lifecycle, Japanese text, comments, versions, attachments,
  ZIP export, trash restore, settings, watch toggle, and light/dark axe checks.

## Follow-ups (still out of scope)

- Daily email digest (cut-line item 4): page notifications remain in-app only, and page
  notifications are excluded from the instant email worker.
- Markdown import (cut-line item 8) and page diff (cut-line item 7).
- Per-space templates and inline/anchored comments (cut-line items 5 and 6).
- Durable production file storage and a deployed worker. The ZIP/attachment path uses the same
  local storage driver as issue attachments.
- Adding members by email from space settings; the current settings screen manages existing
  members.
- 50k-word editor latency profile and full keyboard tree navigation beyond the reorder buttons.

## Security notes

- Every page procedure resolves page -> space access through `can()`; non-members get `NOT_FOUND`.
- Page comments allow authors or `delete_any_comment`; resolve requires `edit_content`.
- Backlinks, searchable lists, attachments, ZIP export, and notification rows filter by effective
  space access; private spaces do not leak through counts or links.
- Upload accepts exactly one of `issueId` or `pageId`; download re-checks parent access on every
  request.
- ZIP entry names are sanitized to prevent path traversal; UTF-8 names are flagged in the archive.
- Archive is read-only: only view/restore/permanent-delete remain available while archived.
- Page notifications exclude the actor and contain only the page id and title already visible to
  the watcher.

## Design review notes

- New UI uses tokens for color, spacing, radii, and type; print CSS intentionally forces black on
  white.
- Light and dark page checks pass axe with no serious or critical violations.
- Japanese titles, comments, attachment names, and exported ZIP names are covered by E2E.
- Empty states exist for spaces, pages, trash, comments, and attachments; errors are announced with
  `role="alert"`.
- Remaining design polish: narrow-screen header density and richer keyboard tree navigation.
