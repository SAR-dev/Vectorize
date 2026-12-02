# Project Plan — Part VII: Open Source Setup (section 11)

*Back to [Part I: Foundations](00-foundations.md); index in [README.md](README.md). Open source from the start (Part I §1). Nothing here changes scope; it makes the project usable and safe for contributors and self-hosters.*

## 11.1 License

- **AGPL-3.0** is the default recommendation (ADR-001 in [Part X](14-appendices.md)). It keeps a network-facing self-hosted tool in the open even when forks are offered as a service.
- The `LICENSE` file is added in Week 0 (W0-04), before any code is published. Every source file carries the SPDX header via Biome/lefthook only if the team decides headers are worth the noise; the repository-level license is sufficient otherwise.
- Dependency license check runs in CI from day 1 (Part XI §15.3): fail on a deny-list, verify every Tiptap extension is MIT-compatible, never add a paid "Pro" extension, and review AGPL compatibility on new direct dependencies.
- Product name and scope `@app/*` are replaced in Week 0 (T0/W0-01). A trademark check is a 30-minute task, not a gate.

## 11.2 Community files (final in S11-07)

| File | Contents |
|---|---|
| `README.md` | One-sentence pitch, screenshot (light + dark, Japanese sample), feature list, quick start (`docker compose up`), link to docs and roadmap parts, license, contributing pointer. No marketing claims we cannot demo. |
| `CONTRIBUTING.md` | Setup in < 10 min (Part I §4.3), conventions pointer to `AGENTS.md`, task-by-ID workflow from Part VI §10.2, commit style, test expectations, ADR rule, and the AI policy from Part XI §15.8. |
| `CODE_OF_CONDUCT.md` | Contributor Covenant 2.1, enforcement contact that is not a personal address. |
| `SECURITY.md` | How to report privately (GitHub private vulnerability reporting), response SLA (acknowledge in 3 working days), supported versions, and "do not open a public issue for a vulnerability". |
| `CODEOWNERS` | Two maintainers own everything; `packages/importers/` and `packages/db/migrations/` require both. |
| `.github/ISSUE_TEMPLATE/*` | Bug report (version, compose file, steps, expected/actual, logs with secrets redacted), feature request (link to a phase/ADR, not a task ID), import problem (sanitized fixture, source version, report JSON). |
| `.github/PULL_REQUEST_TEMPLATE.md` | Task ID, AC boxes, how tested, risk/rollback note, AI-assistance disclosure. |
| `docs/` | User and admin guides, migration guide, ADRs, all in `en` and `ja` (S9-08, S10-08). |

No CLA. Contributions are accepted under the repository license; contributors retain copyright. AI-assisted contributions are welcome under the same rules as everyone else (Part XI §15.8).

## 11.3 Repository structure for contributors

The layout is in Part I §3.3. Contributor-facing orientation:

- `AGENTS.md` (and thin `CLAUDE.md`) hold the rules; `docs/plan/README.md` is the plan index.
- `packages/core` is where business rules live — no Next.js, React or tRPC imports; dependency-cruiser enforces it.
- `packages/db/migrations` are forward-only; editing a merged migration is blocked by a hook and squawk.
- `packages/importers` contains sanitized fixtures only.
- `/dev/ui` is the component gallery and visual-test target; start there for UI work.
- `scripts/backup.sh`, `scripts/restore.sh`, `scripts/seed.ts`, `scripts/loadtest/` are the operational entry points.

## 11.4 CI and distribution (S11-04)

GitHub Actions workflows, all required checks on PRs to `main`:

| Workflow | Checks |
|---|---|
| `ci.yml` | install (pnpm frozen lockfile), Biome, `tsc --noEmit`, Vitest (unit + integration with Testcontainers), dependency-cruiser, squawk, license check, gitleaks, build |
| `e2e.yml` | Playwright on the seeded dev stack: core flows, IME, two-context conflict, imports from fixtures, axe, visual snapshots of `/dev/ui` in light/dark/Japanese |
| `load.yml` (weekly + on release) | k6 against the large seed; compare to 6.15 budgets and fail on regression |
| `security.yml` (weekly + PR) | CodeQL, gitleaks full history, osv-scanner (optional), Renovate PRs grouped weekly |
| `graph.yml` (manual / sprint end) | graphify `--update` check; commit `GRAPH_REPORT.md` only after human review |
| `release.yml` (tag) | multi-arch image (amd64 + arm64) → GHCR, SBOM (Syft), Trivy scan, docs deploy |

Images: one image, two commands (`web`, `worker`), published to `ghcr.io/<org>/<name>:<version>` and `:latest`. Compose references a pinned version by default; `:latest` is documented as a dev-only convenience. Backups remain `pg_dump` + one files directory (Part I §4.4).

## 11.5 Release process (S11-05)

1. Conventional Commits accumulate; `release-please` opens a release PR with changelog and version bump.
2. Gate M6 (Part V-a) is green; all "never cut" items verified.
3. `release-check` skill runs: backup/restore drill, migration rehearsal on a copy of the large seed, image scan + SBOM, docs build in `en`/`ja`, changelog review.
4. Merge the release PR → tag → `release.yml` publishes images + SBOM and deploys docs.
5. Verify the published image by running the documented `docker compose up` from a clean machine; smoke test login, create project, import a fixture.
6. Publish release notes with known limitations (Confluence import "not imported" list, Jira import post-v1, desktop-only Gantt, no SSO, no real-time collaboration, no in-product AI).

Fix releases follow the same flow from a `release/*` branch; migration changes in a patch release require an ADR and a rehearsal.

## 11.6 Announcement and docs (S11-09)

- Announcement template: what it is, who it is for, the 30-second quick start, what v1 deliberately does not do, license, links to the roadmap parts and the issue tracker, and how to contribute.
- Post on the project's channels and relevant communities; keep it factual — no feature that is on the cut line is mentioned as shipped.
- Docs site is deployed with both locales; the Confluence migration guide explicitly lists restrictions/macros/custom fields that are reported, not imported. Jira migration is post-v1 (Part XII).

## 11.7 Governance

- Two maintainers (Dev A, Dev B) with equal rights; no CLA, no foundation, no corporate entity assumed.
- Technical decisions are recorded as ADRs ([Part X](14-appendices.md)); changes to architecture/conventions/schema (sections 3–5) require an ADR plus a PR to the affected part.
- Roadmap decisions happen at phase gates and are written in the decision log; scope changes require an ADR.
- Security reports are handled by maintainers privately; a fix release takes priority over roadmap work.
- Translations live in the repo (`en` source, `ja` at parity in v1); future locales are welcome but must pass `i18n-check`.

## 11.8 Contributor workflow with AI tools

1. Pick a task ID from [Part V](09-roadmap.md) or propose one with an ADR; comment on the issue to claim it.
2. Use the repo's `AGENTS.md` so your assistant follows the same rules; use the skills in `.claude/skills/`.
3. Run the same CI locally; add an authz test for any new procedure; test with Japanese text when touching editor, search, email or files.
4. Disclose AI assistance in the PR and confirm you read every line (Part XI §15.7, §15.8).
5. Never paste real customer data, secrets, or raw Atlassian exports into an issue, a PR, or an AI session — use sanitized fixtures (Part III §7.7).
