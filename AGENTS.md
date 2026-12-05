# Agent guide

Shipped behavior is documented in [`docs/features.md`](docs/features.md); the UI contract is
[`docs/ui-guide.md`](docs/ui-guide.md) plus `packages/ui/src/tokens.css`; the system design is
[`docs/architecture.md`](docs/architecture.md); explicitly deferred work is
[`docs/deferred.md`](docs/deferred.md); the Jira parity status is
[`docs/jira-parity/README.md`](docs/jira-parity/README.md). Read the relevant doc before changing
behavior, and update it in the same change when behavior or scope changes.

## Product in one paragraph

A calm, document-first issue tracker and knowledge base for small teams. Projects contain issues
with four views (list, board, backlog, timeline); spaces contain hierarchical pages. Content is
English and Japanese. Roles are viewer, editor, and admin. The UI is light/dark, token-driven, and
keyboard-first.

## Commands

```bash
pnpm install
cp .env.example .env
docker compose -f docker/compose.dev.yml up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
pnpm typecheck
pnpm test
pnpm lint
pnpm design:audit
pnpm design:legacy
pnpm boundaries
pnpm build
```

The web app is <http://localhost:3000>; Mailpit is <http://localhost:8025>; the token gallery is
<http://localhost:3000/dev/ui>.

## Layout and dependency rules

- `apps/web`: Next.js App Router UI, tRPC, REST routes, SSE.
- `apps/worker`: interval/scheduler worker (no durable queue) and the `app <command>` CLI.
- `packages/core`: domain rules. No Next.js, React, or tRPC imports.
- `packages/db`: Drizzle schema, migrations, client, seed.
- `packages/config`: Zod environment validation.
- `packages/ui`: shared tokens and primitives.
- `packages/editor`: ProseMirror/Tiptap schema and pure conversions; no database access.
- `packages/importers`: Atlassian clients and importers.
- `packages/ui/src/tokens.css` is the canonical visual token source.

`core` may import `db`, `editor` (pure functions only), and `config`. `importers` may import `core`,
`db`, `editor`, and `storage`. `web` and `worker` contain orchestration, not business rules.

## Conventions

- TypeScript strict mode; no `any` unless it is isolated and justified.
- Errors are `AppError` with a stable code and optional `reason`; never leak whether a private
  resource exists. Missing authorization is `NOT_FOUND`, not `FORBIDDEN`.
- Mutations run in one database transaction with their issue events and notifications.
- Generate time-ordered UUIDv7 IDs in the application.
- Store timestamps in UTC (`timestamptz`); render in the user's timezone.
- Soft-delete issues and pages; permanent deletion is admin-only.
- Migrations are forward-only and never edited after merge.
- Conventional Commits, single line only: `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`,
  `test: ...`, `refactor: ...`. No body, no trailers, no co-author lines.
- Use the existing tokens and component states; do not invent colors, spacing, or z-index values.

## Always

- Run the checks for the package you touched, then `pnpm typecheck`, `pnpm test`, and `pnpm lint`
  before reporting completion.
- Add an authorization test for every new procedure.
- Use the `ui-polish` skill for visual work, then run `pnpm design:audit` and the
  `design-system-review` skill before reporting completion.
- Test Japanese text when touching the editor, search, email, or file names.
- Keep server secrets out of client bundles and logs.
- Update the affected doc or design artifact when the contract changes.

## Never

- Edit a merged migration.
- Import `next`, `react`, `react-dom`, or `@trpc/*` into `packages/core`.
- Add runtime network calls other than SMTP, S3, Atlassian, and user-configured webhook delivery.
  Webhooks are the only approved user-controlled outbound HTTP path.
- Add a setting without a written justification.
- Adopt a paid Tiptap Pro extension or an unlicensed dependency.
- Commit `.env`, credentials, tokens, or real customer data.

## Where to look

- Explicitly deferred work: `docs/deferred.md`
- Jira parity program status: `docs/jira-parity/README.md`
- Shipped feature inventory and acceptance notes: `docs/features.md`
- Known limitations: `docs/limitations.md`
- UI behavior guide (how the UI should behave; tokens, states, keyboard, EN/JA, do's/don'ts): `docs/ui-guide.md`
- Canonical design tokens: `packages/ui/src/tokens.css`; live gallery at `/dev/ui`
- System design and package boundaries: `docs/architecture.md`
- Post-v1 feature backlog: `docs/future-features.md`
- UI polish workflow: `.opencode/skills/ui-polish/SKILL.md`
- Design review skill: `.opencode/skills/design-system-review/SKILL.md`
- Editor extension skill: `.opencode/skills/editor-extension/SKILL.md`
- Design audit tool: `scripts/design-audit.mjs` (`pnpm design:audit`)
- Legacy class report and pruner: `scripts/legacy-classes.mjs` (`pnpm design:legacy`, add `--prune`)
- Graph report: `GRAPH_REPORT.md`; query with `graphify query "..."`

## Codebase graph (graphify)

Graphify is installed and the code-only graph exists at `graphify-out/`. The committed architecture
summary is [`GRAPH_REPORT.md`](GRAPH_REPORT.md); generated graph data stays ignored.

Use the graph before broad exploration:

- `graphify query "where is project visibility decided?"` for a focused subgraph.
- `graphify path "authRouter" "createProject()"` for relationships.
- `graphify explain "AuthSettings"` for a concept.
- `graphify section "6.4 Issues"` to print a Markdown section without opening the file.
- Put the same "query graphify first" instruction in every code-exploring subagent prompt.

Read `GRAPH_REPORT.md` for broad architecture context. Read raw source only for lines the graph or
an earlier read already located. If `graphify` is not on `PATH`, use `~/.local/bin/graphify` or run
`uv tool update-shell`.

Keep it current:

- After code changes: `graphify update .` (AST-only, no API cost).
- At sprint end: `graphify update .`, then
  `graphify cluster-only . --no-label --no-viz` and copy `graphify-out/GRAPH_REPORT.md` into the
  committed `GRAPH_REPORT.md`. The graph is code-only until an LLM backend key is configured, so it
  does not model the prose docs semantically.
- Do not commit `graphify-out/` or `.claude/settings.json` (machine-specific hook paths). Run
  `graphify opencode install` and `graphify claude install` once per developer machine.
- Dirty files under `graphify-out/` are expected. A stale graph is the only reason to skip it.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
