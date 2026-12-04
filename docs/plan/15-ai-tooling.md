# Project Plan — Part XI: AI-assisted Development and Tooling (section 15)

*Back to [Part I: Foundations](00-foundations.md). Dev-time tooling only; no runtime dependency and no change to scope or the cut line.*

## 15. AI-assisted development and tooling

*Added in v3. Goal: a two-person team ships an 11-sprint plan with fewer regressions and less repeated explanation. Nothing here changes scope, the cut line, or the "never cut" list. Tools are chosen to match principle 4 (boring technology): everything below runs locally or in CI, and nothing is a runtime dependency of the product.*

### 15.1 Principles

1. **The plan is the source of truth, the agent is a fast typist.** Agents implement a task ID from section 9 against its AC. They do not invent scope.
2. **Rules live in files, not in chat.** `AGENTS.md` (and a thin `CLAUDE.md` that imports it) holds the conventions from section 4 and the dependency rules from 3.3, so every session starts with the same context.
3. **Humans own the risky parts.** Authorization (`can()`), migrations, the importers' idempotency, and the security baseline are written or reviewed line by line by a person. Generated tests may help but never replace review. This matches "never cut: permissions tests, importer idempotency, backup/restore, security review".
4. **Mechanical checks beat reminders.** If a rule can be checked by a tool (boundaries, migration safety, license, secrets), it is a CI job, not a sentence in the docs.
5. **No product data goes to an AI service.** Agents work on the repo, fixtures, and the seed data only. Never paste real Jira/Confluence exports or production data into an agent session; fixtures are sanitized first (see skill `importer-fixture`).

### 15.2 Knowledge graph of the codebase: graphify

[graphify](https://github.com/safishamsi/graphify) is a skill for Claude Code (and Codex, Cursor, Gemini CLI, Copilot and others) that reads a folder of code, docs, PDFs and images and builds a queryable knowledge graph. Code is parsed with tree-sitter (TypeScript is supported); docs such as this plan are processed by the model.

**Why it fits this project**
- The repo will have 8 packages with strict dependency rules (3.3). Questions like "what calls `can()`?" or "what touches `issue_events`?" are graph questions, and the graph answers them without the agent grepping the whole tree.
- The plan (about 1,000+ lines) and the code are two big bodies of text. Putting `PLAN.md` and `docs/adr/` in the graph helps connect "6.10 Search" to `tokenizeForSearch`.
- For an open source project, `GRAPH_REPORT.md` (key "god nodes" and communities) is a cheap architecture overview for new contributors.

**Setup (task T0-03)**
```bash
uv tool install graphifyy          # PyPI name is graphifyy; the command is graphify (Python 3.10+)
graphify opencode install          # AGENTS.md note + OpenCode hook (this repo's agent harness)
graphify claude install            # CLAUDE.md note + Claude Code hooks (per developer machine)
```
Build the first graph with the local AST extractor (no API key or token cost):
```bash
graphify extract . --code-only     # code only; semantic docs need an LLM backend
graphify cluster-only . --no-label --no-viz
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```
After code changes run `graphify update .` (AST only). At sprint end rerun the cluster/report copy
above. Handy queries: `graphify query "..."`, `graphify path "A" "B"`, `graphify explain "name"`,
`graphify section "6.4 Issues"`.

**Rules for using it**
- Build the first graph at the end of Sprint 1, when `packages/core` and `packages/db` have real code; before that it only maps the plan.
- Exclude `node_modules`, `.next`, `dist`, `coverage`, and large fixture folders (check graphify's ignore options in its README for the exact mechanism).
- `graphify-out/` is ignored; `GRAPH_REPORT.md` is committed. `.claude/settings.json` is machine-specific and ignored; each developer runs the two install commands above. After two sprints, decide whether to commit generated graph data for contributors.
- Expect docs and code to be only loosely connected: semantic (doc) nodes and AST (code) nodes link only where extraction found an explicit relationship. Treat the graph as a map for navigation, not as proof. Verify important findings in the code.
- Code-only extraction is free and runs on every update. Semantic doc extraction uses model tokens; run it per sprint, not on every commit.
- Use it before refactors (`graphify affected`/`path`-style questions) and when onboarding, not as a replacement for tests.

### 15.3 Recommended developer tools

Tools marked **core** are recommended for v1; **optional** can wait.

| Area | Tool | Why for this project | Priority |
|---|---|---|---|
| Boundaries | `dependency-cruiser` | 3.3 says boundaries are "enforced with lint boundaries", but Biome alone does not model package layering well. A dependency-cruiser config encodes: `core` never imports `next`/`react`/`@trpc/*`, `editor` never imports `db`. Runs in CI | core |
| Migration safety | `squawk` (Postgres migration linter) | Migrations are forward-only and run under an advisory lock; squawk flags locking and unsafe changes (e.g. index without `CONCURRENTLY`, adding NOT NULL without default) | core |
| Git hooks | `lefthook` + `commitlint` | Fast hooks for Biome, typecheck on staged files, and Conventional Commits (4.1) | core |
| Secrets | `gitleaks` (hook + CI) | `APP_SECRET`, SMTP URLs, Atlassian tokens must never land in git; also scan the fixtures | core |
| Dependency updates | Renovate (or Dependabot) | Grouped weekly PRs; Next.js, Tiptap and Drizzle move fast | core |
| License check | `pnpm licenses list` or `license-checker-rseidelsohn` in CI | 3.2 says to verify every Tiptap extension license and avoid paid Pro extensions; AGPL-3.0 needs compatible dependencies. Fail CI on a deny-list | core |
| Dead code | `knip` | Finds unused exports, files and dependencies in a monorepo | optional |
| Property tests | `fast-check` | Ideal for pure functions: `tokenizeForSearch` (NFKC, bigrams), rank generation (`generateKeyBetween` ordering never collides), workflow transition engine, query parser round-trip, `toMarkdown`/`fromMarkdown` round-trip | core |
| Mutation tests | Stryker (only on `packages/core/permissions`) | Proves the authz tests actually fail when `can()` is broken. Run weekly, not per PR | optional |
| Load tests | `k6` for `scripts/loadtest/` | Verifies the 6.15 budgets on the large seed (list under 300 ms p95, search under 400 ms p95) | core |
| DB insight | `pg_stat_statements` + `EXPLAIN` checks in tests | The slow-query log (over 200 ms) is already planned; add a test that asserts the board and search queries use their indexes | core |
| Accessibility | `@axe-core/playwright` | Already in 6.15 (axe in CI); run it on every page in the `/dev/ui` gallery too | core |
| Design tokens | `scripts/design-audit.mjs` (`pnpm design:audit`) | Checks WCAG contrast for every semantic text/border pair in light and dark, and fails on raw hex/rgb/hsl values outside the token/style layer. Cheap enough for every UI PR | core |
| Visual regression | Playwright screenshots of `/dev/ui` | Sections 8 and 8-a make the gallery and key pages the visual test target; test light, dark, and a Japanese sample | optional |
| Releases | `release-please` (or Changesets) | Works with Conventional Commits; creates changelog and version PRs; fits GHCR image publishing | core |
| Supply chain | Trivy (image scan) + Syft (SBOM) + `osv-scanner` | Self-hosters pull your image; publish an SBOM with each release and scan in CI | optional |
| Static analysis | GitHub CodeQL | Free for open source; catches injection and unsafe file handling (relevant to 6.12) | core |
| Docs site | Docusaurus or Astro Starlight | For `docs/` (user/admin docs, ADRs); both support English and Japanese | optional |
| Local env | `mise` or `.tool-versions` + devcontainer | Pins Node 22 and pnpm so setup stays under 10 minutes (4.3) | optional |

### 15.4 AI skills, subagents, hooks and MCP servers

Keep project skills in `.claude/skills/` (committed), so both developers and contributors get them. Anthropic's `skill-creator` skill can scaffold and test them. Start with the first five; add the rest when the sprint that needs them begins.

**Project skills**

| Skill | What it does | Needed from |
|---|---|---|
| `sprint-task` | Given an ID like `S3-05`, reads the task and its AC (sections 6 and 9), lists files to touch, implements, and checks each AC box before reporting. Refuses work outside the task | Sprint 1 |
| `new-trpc-procedure` | Template for a procedure: Zod input, session resolution, a `core` service call using `can()`, one transaction that writes the activity event and notification rows, and a generated authz test (allowed/forbidden/not-found) | Sprint 1 |
| `new-migration` | Drizzle migration checklist: forward-only, never edit a merged migration, `COLLATE "C"` on ranks, UUIDv7 keys, backfills as separate migrations, run squawk, update the seed | Sprint 1 |
| `adr-new` | Creates `docs/adr/NNN-title.md` from the template in appendix A and links it from the plan | Sprint 1 |
| `i18n-check` | Finds hard-coded strings, keeps `en` and `ja` catalogs in sync, and verifies ICU plurals; checks that new UI has a Japanese fixture | Sprint 1 |
| `editor-extension` | Checklist for a Tiptap extension: license check, `validateDoc` schema update, `toPlainText`/`toMarkdown`/ADF converter support, round-trip test with Japanese text | Sprint 4 |
| `design-system-review` | Compares a component with section 8 tokens (spacing, radius, color roles, focus ring, density) and its page with section 8-a (states, responsive rules, keyboard model); checks light/dark and Japanese font fallback; pair with Anthropic's `frontend-design` skill for layout ideas | Sprint 2 |
| `ui-polish` | Implements a beautification/polish pass within the contract: hierarchy, rhythm, surfaces, empty states, hover/keyboard/touch affordances; runs `pnpm design:audit`, then hands to `design-system-review` | Sprint 2 |
| `importer-fixture` | Sanitizes Atlassian API responses (names, emails, tokens, tenant URLs, ADF text) into committed fixtures; keeps the shape and the awkward edge cases | Sprint 7 |
| `importer-idempotency` | Runs an import twice on a fixture and checks that the second run changes nothing, the mapping/report is complete, and unmapped macros are listed | Sprint 7 |
| `security-review` | Runs the 10.6 baseline checklist: authz on every procedure, CSRF/Origin checks, CSP/referrer/HSTS headers, file response headers (6.12), rate limits, secret handling, `NOT_FOUND` vs `FORBIDDEN` leaks, search counts | every sprint end |
| `release-check` | Backup/restore drill, migration on a copy of the large seed, image scan, changelog, docs build | Sprint 10-11 |

**Subagents** (read-only reviewers, run before opening a PR)
- `boundary-reviewer`: checks the 3.3 dependency rules and that `web`/`worker` contain no business rules.
- `authz-reviewer`: for every changed procedure, confirms the `can()` call, the test, and that unauthorized access returns `NOT_FOUND` where 4.1 requires it.
- `cjk-qa`: runs Japanese fixtures through search, editor, email subjects and file names (the cases in 6.10, 6.11, 6.12).

**Hooks** (in `.claude/settings.json`)
- After edits: run Biome on the changed file; run `tsc --noEmit` for the touched package.
- Before edits: block writes to existing files in `packages/db/migrations/` (forward-only rule), and to `.env`.
- Before searching: the graphify hook (from `graphify claude install`) so questions about structure go to the graph first.

**MCP servers** (local, read-mostly)
- A documentation server (for example Context7) so agents read current Next.js, Tiptap, Drizzle and tRPC docs instead of relying on memory.
- Playwright MCP for exploring the UI and writing E2E tests.
- A PostgreSQL MCP connected **read-only** to the dev database only, for query plans and schema questions. Never point it at real data.
- The GitHub MCP/CLI for issues and PR work.

### 15.5 `AGENTS.md` outline (repo root)

Keep it under about 150 lines. Suggested sections:
1. Project in one paragraph and the four views / role model.
2. Commands: install, dev, test, lint, migrate, seed, reindex (from 4.3 and 4.4).
3. Layout and dependency rules (from 3.3), copied as a short list.
4. Conventions from 4.1: error codes, transactions with events and notifications, time and ID rules, soft delete, naming, commit style.
5. "Always": run tests for the package you touched; add an authz test for each procedure; test with Japanese text when touching editor, search, email or files.
6. "Never": edit a merged migration; import `next`/`react` into `core`; add a setting without a written justification (principle 6); add a Tiptap Pro extension; make network calls other than SMTP, S3, Atlassian (6.15 privacy).
7. Where to find the plan, the ADRs, and the graph report.

### 15.6 New Week 0 / Day 1 tasks

Add these to section 13's checklist. Estimates are suggestions, in dev-days.

| ID | Task | Owner | Est. | Acceptance |
|---|---|---|---|---|
| T0-01 | Write `AGENTS.md` (+ `CLAUDE.md` that imports it) from 15.5 | Dev A | 0.5 d | A fresh agent session can run install, test, and lint without extra instructions |
| T0-02 | CI baseline: Biome, typecheck, Vitest, dependency-cruiser, gitleaks, CodeQL, license check | Dev B | 1.5 d | A PR importing `next` into `core` fails CI; a fake secret is caught |
| T0-03 | Install graphify, run `/graphify .` on the repo with the plan and ADRs, add `graphify claude install` | Dev A | 0.5 d | `GRAPH_REPORT.md` is generated; `graphify query` answers "where is the permission check defined?" once code exists |
| T0-04 | lefthook + commitlint + Renovate config | Dev B | 0.5 d | A bad commit message is rejected locally |
| T0-05 | Create skills `sprint-task`, `new-trpc-procedure`, `new-migration`, `adr-new`, `i18n-check` in `.claude/skills/` | Dev A | 1 d | Each skill is used once on a real task in Sprint 1 and refined |
| T0-06 | Migration hooks: block edits to merged migrations, run squawk in CI | Dev B | 0.5 d | Editing an old migration is blocked locally and in CI |
| T0-07 | `fast-check` setup with first property tests for `tokenizeForSearch` and rank generation | Dev A | 0.5 d | Properties run in `packages/core` tests |

Total about 5 dev-days. Take them from the Sprint 1 buffer or from Week 0; they do not move the 22-week plan if done in Week 0.

### 15.7 Added definition of done (applies to every PR)

- [ ] Task ID and AC boxes referenced in the PR description.
- [ ] CI green, including boundaries, migration lint, license and secret scans.
- [ ] New or changed procedure has an authz test.
- [ ] UI changes checked in light, dark, and with Japanese text.
- [ ] If AI-assisted: the author has read and understood every line; AI use is not a reason to skip review (see 15.8).
- [ ] Graph refreshed (`--update`) at sprint end, not per PR.

### 15.8 Open source and AI policy (for CONTRIBUTING.md)

- Contributions made with AI tools are welcome. The contributor is responsible for the code, its license compatibility, and its tests.
- Use the same `AGENTS.md` for everyone, so contributors' assistants follow the repo rules.
- Do not paste secrets, customer data, or real Atlassian exports into any AI tool or issue.
- Large generated changes without a linked task or ADR are closed.

### 15.9 New risks (add to section 12)

| Risk | Impact | Mitigation |
|---|---|---|
| Agent-written code breaks the `core`/`web` boundary or skips `can()` | Security and architecture drift | dependency-cruiser in CI, `authz-reviewer`, authz test per procedure, human review of `core/permissions` |
| Plan and code diverge because the agent follows an old plan | Rework | Keep `AGENTS.md` pointing to the plan; ADR for every change to sections 3-5; update plan in the same PR |
| Graph is stale or over-trusted | Wrong refactor decisions | `--update` each sprint; verify in code; use graph for navigation only |
| Leaking real data via AI tools or MCP | Privacy breach, and conflicts with 6.15 | Fixtures sanitized by `importer-fixture`; MCP read-only on dev data only; gitleaks |
| Token and tool costs creep up | Budget | Run graph builds per sprint; scope skills narrowly; start with the five core skills |
| Dependency license surprise (Tiptap Pro, AGPL conflicts) | Release blocker | License check in CI from day 1 |

### 15.10 In-product AI (not in v1)

A self-hosted tool for 10-50 users that makes no external calls by default (6.15) should not ship AI features in v1. If requested after v1, candidates are: summarize a page or issue thread, suggest labels, and semantic search. They must be opt-in per instance, use an admin-configured endpoint (including local models), send no data until enabled, and be listed in the privacy section. Add this to the non-goals in 2.2 so the decision is explicit.
