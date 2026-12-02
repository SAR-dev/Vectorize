# GRAPH_REPORT — Sprint 1

**Status:** first architecture map, built by hand from the real Sprint 1 code and the
dependency-cruiser rules. The graphify CLI and model-backed extraction were not available in this
environment (no `uv`, no graph provider credentials), so this report records the decision and the
map that Sprint 1 can already use.

## Decision

- Commit this report so contributors have an architecture overview now.
- Keep `graphify-out/` ignored; do not commit generated graph data yet.
- Revisit in Sprint 2: install `graphifyy`, run `/graphify .`, and replace the hand-built sections
  with graphify output. Per Part XI §15.2, decide after two sprints whether to commit only
  `GRAPH_REPORT.md` or the generated graph as well.
- Regenerate the dependency list at any time with `pnpm boundaries` plus
  `pnpm exec depcruise --config dependency-cruiser.cjs apps packages --output-type text`.

## God nodes

These are the files most other files depend on, or that carry the most cross-cutting rules.

| Node                                  | Why it matters                                                                           |
| ------------------------------------- | ---------------------------------------------------------------------------------------- |
| `packages/db/src/schema.ts`           | Every table, enum, index, and check constraint. Change it with a forward-only migration. |
| `packages/core/src/index.ts`          | Public domain surface consumed by `apps/web` and `apps/worker`.                          |
| `packages/core/src/auth/service.ts`   | Token issuance, eligibility, code lockout, sessions, and email content.                  |
| `packages/core/src/workflows.ts`      | Workflow templates, transition selection, rules, and `resolved_at`.                      |
| `packages/core/src/projects.ts`       | Transactional project creation and visibility-filtered listing.                          |
| `packages/core/src/authz.ts`          | `can()` / `assertCan()` role model.                                                      |
| `apps/web/src/server/context.ts`      | Request → session → tRPC context boundary; owns cookie lifecycle.                        |
| `apps/web/src/server/trpc.ts`         | Procedure factories and `AppError` → tRPC mapping.                                       |
| `apps/web/src/server/routers/_app.ts` | Router composition (`auth`, `projects`, `system`).                                       |

## Communities

| Community     | Members                                                                                                       | Contract                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Configuration | `packages/config`, root `.env.example`                                                                        | Zod-validated environment; no module-level parsing.                              |
| Persistence   | `packages/db`                                                                                                 | Drizzle schema, client, migrations, seed. Extensions `citext` + `pg_trgm`.       |
| Auth          | `core/src/auth/*`, `web/server/routers/auth.ts`, `web/app/login/*`                                            | Scanner-safe GET, consuming POST, 5-code lockout, rate limits, sliding sessions. |
| Work          | `core/src/projects.ts`, `core/src/workflows.ts`, `web/server/routers/projects.ts`, `web/app/(app)/projects/*` | Project + workflow + membership in one transaction; transition engine.           |
| Web shell     | `web/components/app-shell.tsx`, `web/app/(app)/*`, `packages/ui`                                              | Token-driven shell, 17-layout contract, `/dev/ui` gallery.                       |
| Worker        | `apps/worker`                                                                                                 | `app <command>` CLI, migrations, first-admin creation; pg-boss arrives later.    |

## Dependency direction (enforced)

```
apps/web ──► core ──► db
    │          │
    ├──────────┴────► config
    └──────────────► ui
apps/worker ───────► db
```

- `core` does not import Next.js, React, or tRPC.
- `web` imports domain services; it does not hold business rules.
- `db` does not import `core`, `web`, or `ui`.
- `ui` is presentational only.

`pnpm boundaries` reports 81 modules and 119 dependencies cruised, with no violations at the Sprint
1 commit.

## Queries this map should answer

- Where is the permission check defined? → `packages/core/src/authz.ts`.
- What writes `issue_events`? → `packages/core/src/events.ts`, called by
  `packages/core/src/workflows.ts` and later issue services.
- Where is the magic-link GET/POST split? → `apps/web/src/app/login/verify/page.tsx` peeks;
  `apps/web/src/server/routers/auth.ts` consumes.
- What decides whether a project is visible? → `listProjects()` in
  `packages/core/src/projects.ts`.
- Where do workflow defaults live? → `WORKFLOW_TEMPLATES` in
  `packages/core/src/workflows.ts`.

## Limitations

This is an AST-inspired navigation aid, not proof of behavior. Verify important findings in code and
tests. The graph will become materially more useful after Sprint 2 adds issues, boards, and sprints.
