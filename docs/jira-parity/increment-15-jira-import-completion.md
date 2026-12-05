# Increment 15 — Jira import completion (complete)

Status: **complete.** Jira import now maps supported custom fields, imports worklogs, honors run
cancellation, supports resumable CLI reruns, and has an admin config builder.

## Custom fields

- Discovers Jira custom fields through `/rest/api/3/field`.
- Only fields that appear on imported issues are considered.
- Supported mappings:
  - string → text or select (with allowed values)
  - number → number
  - date/datetime → date
  - boolean → checkbox
  - option → select
  - array of strings/options → multi-select
  - user → user
- Missing project fields are created with a stable `jira_<field id>` key and the Jira field name.
- Select options preserve Jira option ids/labels.
- Values are validated with the same core field rules as the UI. Unsupported values or fields are
  skipped without failing the issue; the run reports warnings.

## Worklogs

- Fetches `/rest/api/3/issue/{key}/worklog`.
- Imports author, started time, seconds, and ADF comment as plain text.
- `worklogs` gains `external_source`, `external_id`, and an external uniqueness index.
- Worklogs are idempotent by Jira worklog id.
- Each worklog records an `import_items` outcome.

## Cancellation and resume

- The importer checks the run status every 10 issues. An admin cancel stops the issue loop, skips
  follow-up comments/links/attachments, and finishes the run as `cancelled` with partial stats.
- `app import:jira --resume <run-id>` reads the original run config and starts a new idempotent pass.
  Existing issues, comments, worklogs, and attachments are skipped.
- `--config` remains required for a fresh run.

## Admin config builder

- `/admin/imports/jira` lets an instance admin build `jira.json`, choose a target project, toggle
  attachments, and copy the dry-run/commit commands.
- `/admin/imports` links to both Jira and Confluence config builders and shows Jira run history,
  progress, cancellation, and CSV/JSON reports through the existing generic importer UI.

## Verification

- Jira integration fixture now includes a custom select field and a worklog. The test asserts the
  stored option id/value and worklog duration/comment on first import, and idempotent reruns.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Custom-field mapping UI with per-field preview/override and unsupported-field report download.
- Worklog edits/deletes, issue history, watchers, voters, and remote links.
- Mid-run resume from the same run id rather than starting a new idempotent pass.
- 100k-issue performance/memory proof.
- Jira Server/Data Center remains unsupported.
