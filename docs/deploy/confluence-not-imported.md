# Confluence: what is not imported

The v1 Confluence Cloud importer is intentionally conservative. This page lists what it does not
carry over, so migrations can be planned without surprises. For the import steps, see the
[Confluence migration guide](/deploy/confluence-migration).

## Not imported

| Source feature | Behavior |
| --- | --- |
| Page restrictions and view/edit restrictions | Not imported. Access is controlled by the target space's default and explicit memberships. |
| Inline and anchored comments | Not imported. Only page-level footer comments and one level of replies are carried over. |
| Page versions older than the 50 most recent | Not imported. The latest 50 versions are kept. |
| Full custom-field and plugin fidelity | Not imported. Unknown macros become named `unsupportedMacro` placeholders. |
| Jira links and Jira macros | Kept as text/placeholders or import warnings. Jira import is a post-v1 epic. |
| Page templates | Only the `is_template` flag is carried; template-specific behavior is not reproduced. |
| Users' real account state | Authors become placeholders until an admin merges them. Placeholders cannot sign in or receive notifications. |
| Confluence permissions groups | Not mapped. Membership roles are assigned from the target space defaults and import mapping. |
| Comment attachments, avatars, and profile images | Not imported. |
| Blog posts, databases, whiteboards, and other content types | Not imported in v1. |
| Attachment version history | Only the current attachment file is imported. |
| Labels on comments or attachments | Only page labels are imported, as page tags. |
| Trash contents other than pages | Archived/trashed pages become soft-deleted pages; other trash types are skipped. |

## What happens to unsupported content

- Unknown macros are replaced with a named `unsupportedMacro` placeholder inside the page body.
- Malformed ADF falls back to the storage-XHTML converter when storage content is present; otherwise
  the page is imported with an empty body and a warning.
- Pages whose parent was not imported are placed at the space root and reported as warnings.
- Every skipped, failed, or warned item is recorded in `import_items` and appears in the run report
  (`/admin/imports` → Report CSV / Report JSON).

## Related

- [Confluence migration guide](/deploy/confluence-migration)
- [Confluence 移行ガイド（日本語）](/ja/confluence-migration)
- [Importer contract](/plan/07-importers)
- [Known limitations](/limitations)
