---

name: importer-idempotency
description: Use when testing Confluence/Jira import dry runs or commit reruns.
---

# Importer idempotency

- Use a sanitized fixture, never a live tenant.
- Run discovery twice with the same fixture and compare reports byte-for-byte.
- Assert the dry run writes zero projects, spaces, pages, issues, versions, comments, or attachments.
- Assert `import_secrets` is empty after success/failure.
- For a commit importer, the second run must report only `updated` or `skipped` and create no duplicates.
- Include Japanese titles/body text and at least one warning case.
- Re-run the check after changing mapping, ranks, links, comments, or attachments.
