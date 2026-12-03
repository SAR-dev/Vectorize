---

name: importer-fixture
description: Use when creating or changing sanitized Atlassian/confluence importer fixtures.
---

# Importer fixture

- Never paste a real export, token, tenant URL, email, or customer page into a fixture.
- Replace identities with synthetic values while preserving API shape and awkward edges.
- Keep Japanese titles, body text, full-width characters, half-width katakana, and long names.
- Include hierarchy, archived/trashed pages, unsupported macros, attachments, and missing parents.
- Store fixtures under `packages/importers/fixtures/` and keep credentials out of JSON.
- Add the fixture to a converter or discovery test in the same change.
- Run `pnpm test` and the secret scan; gitleaks must stay clean.
