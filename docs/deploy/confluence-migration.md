# Confluence migration guide

This guide covers the v1 Confluence Cloud importer. The importer is read-only on Atlassian and
runs entirely in the worker/CLI.

## What is imported

- Confluence spaces, names, descriptions, and home pages.
- Page trees, parent/child relationships, and source order.
- ADF and storage-XHTML page bodies.
- Page comments and one-level replies.
- The 50 most recent page versions.
- Page attachments, stored through the configured storage driver.
- Archived/trashed pages as soft-deleted app pages.
- Imported authors as placeholder users.
- Page labels as `pages.tags`.
- Attachment references in page bodies are rewritten to local attachment IDs.

Macros:

- info/note/warning/tip → callout
- expand → toggle
- code → code block
- everything else → named `unsupportedMacro` placeholder

## Not imported

The full list lives in [Confluence: what is not imported](/deploy/confluence-not-imported). In short:

- Confluence page restrictions.
- Inline/anchored comments.
- Versions older than the 50 most recent.
- Full custom-field, plugin, and macro fidelity.
- Real Jira links. They remain warnings/placeholders until the post-v1 Jira importer.
- Page templates beyond the `is_template` flag.
- Users' real account state; authors become placeholders until merged.

## Prerequisites

- The app is running and migrations are applied.
- An active instance admin exists.
- File storage is configured and durable.
- `APP_SECRET` is at least 32 characters.
- For a real tenant, set:

```bash
export ATLASSIAN_EMAIL=admin@example.com
export ATLASSIAN_TOKEN=...
export APP_SECRET=...
```

## Mapping config

Create `import-confluence.json` with non-secret mappings only:

```json
{
  "baseUrl": "https://your-site.atlassian.net",
  "spaceKeys": ["DOCS", "ENG"],
  "includeVersionHistory": true,
  "spaceKeyMap": {
    "DOCS": "DOCS",
    "ENG": "ENGI"
  },
  "userOverrides": {
    "5b10ac8d82e05b22cc7d4ef5": "alex@example.com"
  }
}
```

The admin mapping builder at `/admin/imports/confluence` generates the same file. It never stores
the API token.

`spaceKeyMap` is optional; unmapped spaces use their source key after validation.
`userOverrides` maps Confluence account IDs to active app emails. Unmapped authors become
placeholders.

## Dry run

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json \
  --dry-run
```

A dry run writes only `import_runs`/stats. It does not create projects, spaces, pages, comments,
versions, or attachments. Use it to confirm space/page counts and warnings.

For an offline fixture:

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json \
  --fixture packages/importers/fixtures/confluence \
  --dry-run
```

## Commit

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json
```

The CLI prints a JSON report with created/updated/skipped/failed counts and warnings. Admins can
also download the same run as CSV or JSON from `/admin/imports` (Report CSV / Report JSON).

## Reruns

Rerunning is the supported way to pick up changes:

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json
```

- Spaces and pages match on `external_source + external_id`.
- Unchanged pages are `skipped`.
- Changed pages are `updated`.
- Comments, versions, and attachments are not duplicated.
- A rerun with unchanged source order keeps the same ranks.

## Resume and cancellation

A failed or cancelled commit can be resumed with its run ID:

```bash
pnpm --filter @app/worker cli import:confluence \
  --resume <run-id> \
  --fixture packages/importers/fixtures/confluence
```

Cancellation:

- Admins can cancel a queued/running run from `/admin/imports`.
- The worker checks the run status before each space/page batch.
- A cancelled run keeps committed rows, deletes import secrets, and can be resumed.

## Placeholder users

Imported authors show up at `/admin/users`. Merge a placeholder into an active account to repoint:

- issue assignee/reporter fields
- comments and page versions
- page creators/editors
- memberships and watchers
- notifications and entity links
- attachments and import runs

Membership roles fold to the higher role.

## Verification after import

1. `/admin/imports` shows a `succeeded` run with warnings.
2. `/spaces` shows the new space and page tree.
3. A Japanese page opens with formatting and attachments.
4. Search finds imported Japanese text.
5. Comment authors are placeholders or mapped real users.
6. `/admin/users` merges placeholders.
7. Re-run the import and confirm only `skipped` outcomes.

## Performance

A generated 1,000-page fixture can be created with:

```bash
pnpm fixtures:confluence /tmp/vectorize-confluence-fixture 1000
```

The gated benchmark runs with:

```bash
RUN_IMPORT_BENCHMARK=1 pnpm --filter @app/importers exec vitest run \
  src/confluence-large.integration.test.ts
```

Target: no failures, bounded memory, and a single 1,000-page import under 60 seconds locally.
