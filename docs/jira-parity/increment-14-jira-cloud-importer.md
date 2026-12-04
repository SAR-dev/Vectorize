# Increment 14 — Jira Cloud importer (CLI-first complete)

Status: **complete for the CLI-first import surface.** Discovery/dry run, project and status mapping,
issues, hierarchy, sprints, labels, components, versions, comments, links, aliases, attachments, and
a double-run idempotency test are shipped. UI step-through, resume/cancel, worklogs, and custom-field
mapping remain follow-ups.

## CLI

```bash
pnpm app import:jira --config jira.json --dry-run
pnpm app import:jira --config jira.json
pnpm app import:jira --fixture packages/importers/fixtures/jira --dry-run
```

`jira.json`:

```json
{
  "baseUrl": "https://example.atlassian.net",
  "projectKey": "ENG",
  "targetProjectKey": "ENG",
  "includeAttachments": true
}
```

- `targetProjectKey` or `targetProjectId` imports into an existing project.
- With neither, the importer creates a private project with the Jira key/name and the simple
  workflow.
- Credentials come from `ATLASSIAN_EMAIL` and `ATLASSIAN_TOKEN`; `APP_SECRET` is required when the
  importer stores credentials for its run.
- Run history, progress, stats, and report downloads appear on `/admin/imports`.

## Discovery and dry run

- Fetches project, statuses, issue types, sprints, issue count, attachment count, users, labels,
  components, and versions.
- Reports skipped custom fields as warnings.
- Writes an `import_runs` row with `source = jira_cloud`, progress events, and no domain rows.

## Mapping

| Jira | Vectorize |
|---|---|
| Project | Existing target project or a new private simple-workflow project |
| Status | Target status by name, else by category, else the initial status |
| Issue type | Target type by name, else inferred base type (epic/story/task/bug/subtask) |
| Priority | Highest/high/medium/low/lowest with Blocker/Critical/Minor/Trivial aliases |
| User | Email match, otherwise a Jira placeholder user |
| Labels | Existing labels or created in the target project |
| Components / versions | Existing by name or created |
| Sprints | Existing by name or created; state mapped to planned/active/closed |
| Description/comments | ADF converted with `adfToDoc` and plain text |
| Estimate | Original estimate seconds → hours when the target uses hours |

## Import behavior

- Issues are ordered parent-first by hierarchy depth and created through the core issue service, so
  ranks, search vectors, events, notifications, and automation stay consistent.
- External source/id/URL/updated-at are stored on issues; Jira keys become `issue_key_aliases` when
  the target project key differs.
- Parent links are applied after creation; Jira issue links map to blocks/relates/duplicates.
- Comments and attachments are idempotent by Jira external id.
- The importer skips unchanged issues when Jira `updated` is not newer than the stored external
  timestamp; a second run creates nothing.
- Every issue/comment/attachment records an `import_items` outcome.
- Credentials are encrypted for the run and deleted on completion or failure.

## Verification

- New integration test with a sanitized Japanese fixture covers dry run, project/status/type
  mapping, epic → story → subtask hierarchy, sprint, labels, component, versions, comment,
  attachment, link, key alias, and a second-run skip.
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, `pnpm build`, `pnpm docs:build`,
  `pnpm design:audit`, and `pnpm boundaries`.

## Follow-ups

- Admin step-through mapping UI and per-field mapping preview.
- Custom-field mapping and Jira field/scheme discovery.
- Worklogs, issue history, watchers, voters, and remote links.
- Resume/cancel for long Jira runs and 100k-issue memory/performance proof.
- Jira Server/Data Center is not supported (Cloud only).
- Comment edits/deletes and attachment version replacement are not replayed.
- Status mapping does not recreate Jira workflow transitions; imported issues use the target
  project workflow.
