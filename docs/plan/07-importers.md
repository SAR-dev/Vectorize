# Project Plan — Part III: Importers — Confluence Cloud in v1, Jira Cloud post-v1 (section 7)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). This is the riskiest part of the project: external APIs, hostile data, idempotency, and secrets. Per Part I §15.1, humans review the importer's idempotency and credential handling line by line. v1 tasks live in [Part V](09-roadmap.md) Sprints 7 and 9; the Jira importer tasks (`S8-*`) are post-v1 and live in [Part XII](16-post-v1.md).*

## 7.0 Goals, non-goals, principles

**v1 goal:** an admin can move a real **Confluence Cloud** workspace into a fresh instance with a
preview, one click, and a report that says exactly what was skipped — without losing the audit trail
(pages, versions, authors, dates, attachments). The Jira Cloud importer is the post-v1/v2 extension
described in [Part XII](16-post-v1.md); its detailed mappings remain in this document so the contract
does not drift before implementation.

**Non-goals (see Part I §2.2):**

- Full-fidelity Jira custom fields, issue-type/screen/permission schemes, automations, and workflow post-functions.
- Confluence page restrictions, page properties/report macros, and non-mapped macros: **report them in the import report, render a placeholder in content, never silently drop them**.
- Importing from Jira/Confluence Server/DC in v1 (Cloud REST APIs only; adapter is a clean interface so Server can be added later).
- SSO, guest accounts, or writing anything back to Atlassian. The importer is read-only on the source.

**Principles:**

1. **Dry-run first.** Every import has a `dry_run` pass that produces the mapping and the skip list; the commit pass uses the exact same code path with writes enabled.
2. **Idempotent by external ID.** Re-running a completed import updates what changed and creates nothing twice (7.6).
3. **No secrets in the database in plain text, in job payloads, in logs, or in fixtures** (7.7).
4. **Partial success is a first-class outcome.** One bad issue must not abort a 100k-issue import; it becomes an `import_items` row with `outcome = 'failed'` and the run continues.
5. **Sanitized fixtures only** (skill `importer-fixture`). Never commit or paste a real export into a repo, an issue, or an AI session.

## 7.1 High-level flow

```
/admin/imports  ──(1) Connect──▶  credentials (kept in browser memory only)
                ──(2) Discover──▶  source projects / spaces, counts, fields, warnings
                ──(3) Map──▶      target project/space, status mapping, user mapping, dry-run report
                ──(4) Run──▶      worker (CLI/scheduler) → Atlassian client → core services
                                  progress via SSE (/api/events) → (5) Report + download
```

Run states (`import_runs.status`, Part I §5.4): `queued → running → succeeded | failed | cancelled`. A `dry_run` run follows the same state machine but writes no domain rows (only `import_items` with `outcome = 'warning'|'skipped'`). Every item outcome is one of `created`, `updated`, `skipped`, `failed`, `warning`.

In v1 there is one run: `confluence_cloud`. The Jira run (`jira_cloud`) is post-v1. Cross-source
links are resolved against targets that exist locally: a Confluence page referencing an imported page
or issue becomes an `entity_link`; a link to a Jira issue, or to a target not selected for import,
keeps its original URL/title as a placeholder and is reported as `warning`. When the Jira importer
ships, the same final pass resolves links in both directions.

## 7.2 Atlassian HTTP client (`packages/importers`)

One client, two API surfaces, shared transport. v1 implements the Confluence surface; the Jira
column below is the post-v1 contract, not v1 scope.

| Concern | Jira Cloud | Confluence Cloud |
|---|---|---|
| Base | `/rest/api/3` | `/wiki/api/v2` (fall back to `/wiki/rest/api` for fields v2 lacks) |
| Auth | `Authorization: Basic base64(email:api_token)` over HTTPS only | same |
| Pagination | `/search/jql` with `nextPageToken` (cursor); fall back to `startAt/maxResults` when a tenant lacks cursor support | `/spaces`, `/pages`, `/pages/{id}/descendants` with `cursor` + `limit` |
| Expand | `renderedFields`, `names`, `names` for ADF body; `changelog` only for a bounded version import | `body.storage`, `body.atlas_doc_format`, `version`, `ancestors` |
| Rate limits | Respect `429` + `Retry-After`, and `X-RateLimit-*` headers; exponential backoff with jitter, max 5 retries | same |
| Timeouts | 30 s connect / 60 s read; abort on cancellation | same |
| Audit | Log request ID and status code only. **Never log the Authorization header, query strings with tokens, or response bodies** | same |

Transport rules:

- Concurrency is bounded (default 4 requests in flight per run) and configurable per tenant after the first `429`.
- Responses are validated with Zod against a minimal shape; unknown fields are ignored, never passed through into the database.
- Each page of results is checkpointed in `import_items`/run `stats` so a cancelled run can resume from the last completed cursor.
- All HTTP happens in the **worker**, never in the browser and never in the web process. The UI only sends the selection and mapping; credentials go straight to the encrypted `import_secrets` row via a tRPC procedure.

## 7.3 Data mapping

### 7.3.1 Jira Cloud → app (post-v1 reference)

| Source | Target | Conversion / rules |
|---|---|---|
| Jira project key + name | `projects` (`key`, `name`, `description`, external id) | Key is uppercased; if it collides with an existing project the admin chooses "reuse" or a new key in the Map step. Reserved keys from Part I §6.2 still apply. |
| Jira statuses | `statuses` (`name`, `category`, `color`, `position`) | Jira status category maps `new→todo`, `indeterminate→in_progress`, `done→done`. Duplicate names get a numeric suffix; color comes from Jira status category as a starting point, editable afterwards. |
| Jira transitions | `transitions` | Only the *reachable* pairs are imported (from/to status ids), with no rules. Jira validators/conditions/post-functions are **reported, not imported**. |
| Jira issue types | `issues.type` | `Epic→epic`, `Story→story`, `Task→task`, `Bug→bug`, `Sub-task→subtask`, unmapped→`task` with a warning. Jira "issue type scheme" detail is not imported. |
| Jira issue | `issues` | `number` allocated by the target project counter (keys never reused from the source unless the key alias is kept — see below); `title`, `body` (7.4), `body_text`, priority (`Blocker/Critical→highest`, `Major→high`, `Minor→low`, else `medium`), estimate from the configured estimate field (story points or seconds→hours, per project `estimate_unit`), `start_date`/`due_date`, `created_at`/`updated_at`, `resolved_at` from the done status, `version = 1`. |
| Jira key (current + historical) | `issues` key and `issue_key_aliases` | On import, the current Jira key is allocated as the app key when available. Old keys from a moved issue are inserted into `issue_key_aliases`; `/browse/OLD-12` redirects (Part I §6.4). |
| Parent / subtask | `issues.parent_id` | Imported after all issues exist, in dependency order; hierarchy is validated by `core` (Part I §5.5) and violations are reported, never forced. |
| Jira links | `issue_links` | `Blocks→blocks`, `Relates→relates`, `Duplicates→duplicates`; `is blocked by` is stored as the inverse `source blocks target`. Other link types → `relates` + warning. |
| Jira sprints | `sprints` + `issues.sprint_id` | Active sprint → `active`, future → `planned`, completed → `closed`; dates and goal imported. Only one `active` sprint per project — extras become `planned` with a warning (unique index from Part I §5.2). |
| Jira labels | `labels` + `issue_labels` | Case preserved; duplicates folded per project. |
| Jira comments | `comments` | Author mapped via 7.5; body via 7.4; created/updated times preserved; soft-deleted comments skipped with a warning. |
| Jira attachments | `attachments` | Downloaded in bounded batches to `storage` under the random key scheme (Part I §6.12); original filename kept only in DB; SHA-256 verified; failures become `failed` items and never abort the run. |
| Jira users | `users` | 7.5. |
| Jira worklog / time tracking | — | Not imported; reported in the summary. |
| Jira custom fields | — | Not imported in v1; listed by name/type in the dry-run report. |

### 7.3.2 Confluence Cloud → app

| Source | Target | Conversion / rules |
|---|---|---|
| Confluence space | `spaces` (`key`, `name`, `description`, external id) | Same collision rules as projects. Home page is set after pages are imported. |
| Confluence page tree | `pages.parent_id`, `pages.rank` | Sibling order is preserved using `generateKeyBetween` (Part I §5.5) in traversal order; ancestors must be imported before children. Orphan pages whose parent was not selected become top-level with a warning. |
| Confluence page | `pages` | `title`, `body` (7.4), `body_text`, `rank`, `version` (reset to 1 in v1), `tags` from Confluence labels, `created_by`/`updated_by` via 7.5, timestamps preserved. |
| Page versions (cut-line item 1) | `page_versions` | **First** implementation imports version history as snapshots, capped at the most recent 50 versions per page; if the schedule slips, import only the latest version (no `page_versions` rows) and say so in the report and docs. Never half-import: the choice is made in the Map step and stored in run `config`. |
| Page comments / inline comments | `comments` | Page-level thread with one level of replies; resolved state from Confluence `resolution`; anchors not supported in v1 (6.8) → anchored inline comments are imported as page-level with a warning. |
| Page attachments | `attachments` | Same as Jira attachments; referenced images in `body` are rewritten to app file IDs. |
| Page labels | `pages.tags` | Confluence labels become tags. |
| Page restrictions | — | Not imported; counted and reported so the admin can reapply permissions manually. |
| Confluence templates | `pages.is_template` | Imported as templates when the source marks them; per-space templates are a cut-line item (Part I §2.3) but the flag itself is harmless and stays. |
| Archived / trashed pages | `pages.deleted_at` | Imported as soft-deleted so they appear in the space trash; permanent-deleted pages are not available from the API. |

## 7.4 Content conversion

All converters are **pure functions in `packages/editor`**, shared by the worker and tests (Part I §3.3). They emit only nodes/marks from the v1 schema (Part I §6.7); every output goes through `validateDoc(doc)` before a write.

| Input | Function | Notes |
|---|---|---|
| Jira ADF (`body.atlas_doc_format.value`) | `adfToDoc(adf)` | Map paragraphs, headings, lists, task lists, blockquote, codeBlock (language), rule, table (with `colspan`/`rowspan` rendered read-only-safe), mediaSingle/mediaGroup → image/file blocks, panel → callout, expand → toggle, mention → mention, inlineExtension/extensions → unsupported-macro placeholder. Unknown node types become a placeholder node with the type name, never raw HTML. |
| Jira wiki markup (fallback when ADF is absent) | `fromMarkdown()` after a small wiki→Markdown pre-pass | Documented limitations; fixture-based golden tests. |
| Confluence storage XHTML | `storageToDoc(xhtml)` | Sanitize with an allow-list (no scripts, events, `style`, foreign objects); map `h1..h6→heading`, `p`, `ul/ol/li`, `blockquote`, `pre`, `table`, `hr`, `<ac:image>` → image block, `<ac:link>` → page link or issue reference, `<ac:structured-macro>` → supported callout/toggle or placeholder, `<ac:emoticon>` → emoji text. |
| Confluence ADF (`body.atlas_doc_format.value`) | `adfToDoc(adf)` | Preferred over storage XHTML when present, because conversion is better tested. |
| HTML pasted from a page body | existing paste cleaner (6.7) | Same allow-list; no inline styles survive except text marks. |

**References:** `extractReferences(doc)` runs on every converted body and produces `entity_links`: `@mentions` → users, issue chips → issues (by key or external id), page links → pages (by Confluence page id). If the target is not imported, the chip keeps the original URL/title and is reported as `warning`.

**Macros:** only callout/toggle/code/table are supported. Everything else becomes an `unsupported-macro` placeholder node containing the macro name and its plain-text fallback (when available). The report lists each macro name with a count and the pages it appeared on; admins can search for the placeholder after import.

**Japanese:** every converter has a fixture with Japanese titles, body text, full-width characters, and a half-width katakana query; `toPlainText`, `body_text`, and `search_title`/`search_body` must round-trip without corruption (AC in Part I §6.10).

## 7.5 Users, placeholders, and merging

- Jira/Confluence account IDs are **not email addresses**. The first time an author is seen, create a user row with `email = 'jira-<accountId>@placeholder.invalid'` (or `confluence-<accountId>@placeholder.invalid`), `is_placeholder = true`, `status = 'invited'`, `external_source`, `external_id`, and a display name from the source.
- Placeholders never receive login emails (Part I §6.1) and never notify anyone. If a placeholder is @mentioned, the editor warns and no notification is created (6.9).
- `/admin/users` offers **Merge placeholder**: pick the placeholder and a real active user; all FKs (`issues.assignee_id`, `reporter_id`, `comments.author_id`, `page_versions.author_id`, `watchers`, `notifications`, `attachments.uploader_id`) are repointed in one transaction, `entity_links` targets are rewritten, and the placeholder is deleted. Memberships are folded with the higher role. This is task S9-05 and needs a rollback test on a copy of the database.
- If an account's real email is already a user (matched by verified email from the source, only when the tenant exposes it), the importer links to that user instead of creating a placeholder and records the choice in the Map step.
- The admin can override any mapping in the Map step before running; overrides are stored in `import_runs.config` (no secrets).

## 7.6 Idempotency, reruns, resume, cancellation

- Every imported row carries `external_source` + `external_id` with a unique partial index (Part I §5.2, §5.3). The lookup `source+external_id → internal id` happens once per item type and is cached per run.
- **First run:** missing rows are created, `outcome = 'created'`. **Second run:** rows are looked up and updated only when the source's `external_updated_at` is newer; `outcome = 'updated'` or `'skipped'`. Nothing is duplicated: no duplicate comments, attachments, links, labels, or page versions.
- Reruns are the supported way to pick up source changes; the report shows `created/updated/skipped/failed/warning` counts per kind so a second run that reports only `skipped` is unambiguous proof of idempotency.
- Reordering is idempotent too: ranks are recomputed from the source order in the same transaction, and a rerun with unchanged source order produces identical rank strings.
- **Resume:** each API page is a checkpoint (cursor + counts in `import_runs.stats`). A cancelled/failed run can be retried; the worker skips completed cursors using the unique external IDs.
- **Cancellation:** the UI sends cancel → run status `cancelled` → the worker checks a cancellation flag before each page and each write batch, rolls back the in-flight transaction, deletes `import_secrets`, and writes a final report with what was already committed.
- The skill `importer-idempotency` (Part I §15.4) runs the entire import twice against a fixture and fails if the second run creates anything. This is part of the "never cut" list.

## 7.7 Security and privacy

- Credentials entered in step (1) are sent once over HTTPS to a tRPC procedure that encrypts them with `APP_SECRET` (AES-256-GCM) into `import_secrets`, keyed by `run_id`. They are **never** written to `import_runs.config`, the worker job payload, logs, browser storage, or fixtures.
- `import_secrets` is deleted when the run finishes or is cancelled, and purged after 7 days regardless by a nightly job. The decrypt key never leaves the worker.
- Fixtures produced by `importer-fixture` replace every email, name, tenant URL, token, and ADF text with synthetic values while preserving shape and awkward edge cases. gitleaks scans them in CI (Part I §15.3).
- Outbound network calls are limited to SMTP, optional S3, and Atlassian during imports (Part I §6.15 privacy). No analytics, no telemetry to Atlassian beyond read APIs.
- Imported external URLs are stored for display only and never fetched by the browser automatically; a CSP blocks mixed content and inline scripts in rendered content.

## 7.8 Performance and progress

- v1 target: 10k Confluence pages imported into the large seed environment without exceeding the 6.15 query budgets afterwards. The post-v1 Jira target is 100k issues. Imports are bounded by the source API, so the target is **progress visible within 2 s** and **no memory growth over a long run**, not a fixed wall-clock time.
- Write in batches of 100–500 items per transaction, inside `core` service calls (permissions and events still apply). The worker runs batches sequentially; a failed batch is recorded and the run can be resumed.
- Progress events are published with Postgres `LISTEN/NOTIFY` and pushed to the admin via SSE (`/api/events`): `run_id`, `status`, `kind`, `processed`, `total`, `errors`, and a human-readable current phase.
- The report is generated from `import_items`: totals by kind and outcome, a downloadable CSV/JSON, the list of unmapped statuses/link types/macros/custom fields, and the list of placeholder users to merge.

## 7.9 UI and CLI parity

**UI (`/admin/imports`)** — four steps, each with Back/Next and a persistent summary:

1. **Connect** — source type, base URL, email, API token; a "Test connection" button; token field is `type=password` and never echoed.
2. **Discover** — source projects/spaces with counts, detected statuses, link types, macros, and custom fields; admin selects what to import.
3. **Map** — target space per source, user overrides, Confluence version-history choice (cut line 1); **Run dry run** shows the skip list and counts. Jira status/estimate mapping is post-v1.
4. **Run** — progress bar with phase and counters, live log of warnings, Cancel button, then the report with download.

**CLI (`apps/worker`)** — same importers and same options:

```bash
pnpm app import:confluence --config import-confluence.json --dry-run
pnpm app import:confluence --config import-confluence.json --resume <run-id>
# Post-v1: pnpm app import:jira --config import-jira.json [--dry-run]
```

The config file contains mappings and selections **only**; credentials come from environment variables (`ATLASSIAN_EMAIL`, `ATLASSIAN_TOKEN`) or a prompt, and are encrypted into `import_secrets` exactly as in the UI. The CLI prints the same report to stdout and writes it to a JSON file.

## 7.10 Acceptance criteria

### v1 — Confluence Cloud

- [ ] A dry run of a fixture with 1,000 Confluence pages writes zero domain rows and produces a complete mapping/skip report.
- [ ] ADF and Confluence storage fixtures with headings, task lists, tables, code, mentions, issue chips, page links, and Japanese text produce schema-valid docs with correct `entity_links`.
- [ ] Unsupported macros render as named placeholders and are listed in the report; no raw macro HTML reaches a page.
- [ ] Two runs with unchanged source page order produce identical `pages.rank` values.
- [ ] With Confluence version-history import enabled, at most 50 versions per page are stored; with it cut, only the latest version is reported in the UI and docs.
- [ ] Placeholder users are created for unknown Confluence authors; no author is silently dropped.

### Shared importer guarantees (v1 and post-v1)

- [ ] Importing the same fixture twice yields identical row counts; the second run reports `updated` or `skipped` for every item and creates no duplicates (**never cut**).
- [ ] Cancelling mid-run leaves a consistent database, deletes `import_secrets`, and the run can be resumed.
- [ ] No secret appears in logs, `import_runs.config`, worker payloads, git, or the report (gitleaks + explicit assertions).
- [ ] A placeholder user is merged into a real user in one transaction; all references resolve afterwards and a rollback test passes.
- [ ] Progress appears in the UI within 2 s of job start and updates at least once per batch.
- [ ] CLI and UI imports of the same fixture produce equivalent databases (compared by an export of external IDs and outcomes).

### Post-v1 — Jira Cloud

- [ ] A dry run of a fixture with 1,000 Jira issues writes zero domain rows and produces a complete mapping/skip report.
- [ ] All Jira statuses map to the three categories; unmapped issue types and link types appear in the report with counts.
- [ ] A moved Jira issue's old key redirects via `issue_key_aliases`; the new key resolves normally.
- [ ] ADF and wiki-markup Jira fixtures with headings, task lists, tables, code, mentions, issue chips, links, and Japanese text produce schema-valid docs.
- [ ] 100k-issue Jira fixture shows bounded memory and visible progress.
