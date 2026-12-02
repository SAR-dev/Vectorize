# Graph Report - Vectorize  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 997 nodes · 2311 edges · 59 communities (50 shown, 9 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d38d2a6a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- service.ts
- issue-detail-panel.tsx
- package.json
- schema.ts
- context.ts
- core/package.json
- src/projects.ts
- biome.json
- postgres
- db/package.json
- next
- sprint1.integration.test.ts
- config/package.json
- lucide-react
- compilerOptions
- tasks
- web/package.json
- worker/package.json
- parser.ts
- sprint1.spec.ts
- ui/package.json
- compilerOptions
- newId
- env
- src/issues.ts
- core/src/index.ts
- db/src/index.ts
- src/sprints.ts
- ui/page.tsx
- authz.ts
- issue-list-page.tsx
- IssueDetailPanel
- ci.yml
- steps
- postgres
- with
- e2e
- tsconfig.base.json
- worker/tsconfig.json
- db/src/index.ts
- jobs
- config/tsconfig.json
- core/tsconfig.json
- board-page.tsx
- errors.ts
- ui/tsconfig.json
- scripts
- app/layout.tsx
- next.config.ts
- app-shell.tsx
- login/page.tsx
- server/trpc.ts
- cx.ts
- pnpm-workspace.yaml
- @playwright/test
- engines

## God Nodes (most connected - your core abstractions)
1. `AppError` - 63 edges
2. `next` - 30 edges
3. `newId()` - 23 edges
4. `next-intl` - 23 edges
5. `getDb()` - 22 edges
6. `IssueListPage()` - 20 edges
7. `resolveProjectContext()` - 18 edges
8. `lucide-react` - 18 edges
9. `requestLogin()` - 16 edges
10. `listIssues()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `updateQuery()` --calls--> `parseQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `requireProjectAccess()` --calls--> `AppError`  [EXTRACTED]
  apps/web/src/server/access.ts → packages/core/src/errors.ts
- `ProfileSettingsPage()` --calls--> `listSessions()`  [EXTRACTED]
  apps/web/src/app/(app)/settings/profile/page.tsx → packages/core/src/auth/service.ts
- `VerifyPage()` --calls--> `peekLoginToken()`  [EXTRACTED]
  apps/web/src/app/login/verify/page.tsx → packages/core/src/auth/service.ts
- `IssueListPage()` --calls--> `parseQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts

## Import Cycles
- None detected.

## Communities (59 total, 9 thin omitted)

### Community 0 - "service.ts"
Cohesion: 0.08
Nodes (50): Context, deliverEmail(), getTransporter(), authRouter, codeInput, emailInput, finishLogin(), scheduleLoginEmail() (+42 more)

### Community 1 - "issue-detail-panel.tsx"
Cohesion: 0.16
Nodes (19): Destination, IssuePriority, IssueType, LinkType, Patch, IssuePriority, IssueType, IssueDetail (+11 more)

### Community 2 - "package.json"
Cohesion: 0.13
Nodes (19): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3, vitest@5.1.2 (+11 more)

### Community 3 - "schema.ts"
Cohesion: 0.07
Nodes (29): bytea, citext, inet, issueKeyAliases, issueLinks, issuePriority, IssuePriority, issueType (+21 more)

### Community 4 - "context.ts"
Cohesion: 0.06
Nodes (58): handler(), dynamic, PageProps, ProjectBacklogPage(), dynamic, PageProps, ProjectBoardPage(), dynamic (+50 more)

### Community 5 - "core/package.json"
Cohesion: 0.09
Nodes (28): dependencies, @app/db@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2, @types/node@26.6.11 (+20 more)

### Community 6 - "src/projects.ts"
Cohesion: 0.13
Nodes (23): CreateProjectForm(), onNameChange(), NewProjectDialog(), WorkflowId, defaultRoleForAccess(), normalizeProjectKey(), PROJECT_KEY_PATTERN, ProjectAccess (+15 more)

### Community 7 - "biome.json"
Cohesion: 0.09
Nodes (22): files, includes, formatter, enabled, indentStyle, indentWidth, lineWidth, quoteStyle (+14 more)

### Community 8 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 9 - "db/package.json"
Cohesion: 0.07
Nodes (35): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+27 more)

### Community 10 - "next"
Cohesion: 0.13
Nodes (18): StatusCategory, WorkflowStatus, WorkflowTransition, DeletedIssue, SessionRow, dynamic, metadata, VerifyPage() (+10 more)

### Community 11 - "sprint1.integration.test.ts"
Cohesion: 0.19
Nodes (13): baseSettings, createUser(), insertTestIssue(), makeIssue(), request(), settings(), setupIssueProject(), verifyCode() (+5 more)

### Community 12 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 14 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution (+8 more)

### Community 15 - "tasks"
Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, globalPassThroughEnv, $schema, tasks, build (+6 more)

### Community 16 - "web/package.json"
Cohesion: 0.05
Nodes (48): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/ui@workspace:*, dotenv@18.0.10, lucide-react@1.86.0, next@16.4.6 (+40 more)

### Community 17 - "worker/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @app/core@workspace:*, @app/db@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, tsx@4.23.15, @types/node@26.6.11 (+16 more)

### Community 18 - "parser.ts"
Cohesion: 0.10
Nodes (35): dateFields, equalityFields, fieldSet, isFieldOperator(), IssueQuery, isWhitespace(), orderedFields, parseQuery() (+27 more)

### Community 19 - "sprint1.spec.ts"
Cohesion: 0.23
Nodes (10): beginLogin(), escapeRegExp(), LoginMail, MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, parseLoginMail() (+2 more)

### Community 20 - "ui/package.json"
Cohesion: 0.16
Nodes (13): devDependencies, @types/node@26.6.11, typescript@5.9.3, exports, ./tokens.css, @types/node, typescript, name (+5 more)

### Community 21 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, incremental, jsx, noEmit, paths, plugins, exclude (+2 more)

### Community 22 - "newId"
Cohesion: 0.52
Nodes (5): filtersRouter, createSavedFilter(), deleteSavedFilter(), listSavedFilters(), savedFilters

### Community 23 - "env"
Cohesion: 0.20
Nodes (10): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+2 more)

### Community 24 - "src/issues.ts"
Cohesion: 0.10
Nodes (49): createInput, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail(), updateInput (+41 more)

### Community 25 - "core/src/index.ts"
Cohesion: 0.14
Nodes (25): IssueEventInput, newId(), projectInitialStatusName(), RateLimitInput, RateLimitResult, Transaction, TransactionCallback, withTransaction() (+17 more)

### Community 26 - "db/src/index.ts"
Cohesion: 0.23
Nodes (15): COMMANDS, createAdmin(), databaseUrl(), main(), migrate(), printHelp(), rebalanceProjectRanks(), snapshotActiveSprints() (+7 more)

### Community 27 - "src/sprints.ts"
Cohesion: 0.24
Nodes (15): isoDate, sprintsRouter, addDays(), completeSprint(), createSprint(), deleteSprint(), getActiveSprint(), recordSprintSnapshot() (+7 more)

### Community 28 - "ui/page.tsx"
Cohesion: 0.33
Nodes (4): accentTokens, neutralTokens, semanticTokens, typeRows

### Community 29 - "authz.ts"
Cohesion: 0.18
Nodes (12): requireProjectAccess(), requireProjectView(), Action, adminActions, assertCan(), editorActions, effectiveRole(), highestRole() (+4 more)

### Community 30 - "issue-list-page.tsx"
Cohesion: 0.18
Nodes (14): Cursor, formatDate(), isOverdue(), IssueListPage(), applyQuery(), load(), onIssueCreated(), removeTerm() (+6 more)

### Community 31 - "IssueDetailPanel"
Cohesion: 0.15
Nodes (9): BacklogPage(), moveIssue(), reload(), run(), formatDateTime(), isConflict(), IssueDetailPanel(), save() (+1 more)

### Community 32 - "ci.yml"
Cohesion: 0.25
Nodes (7): name, on, pull_request, push, permissions, contents, branches

### Community 33 - "steps"
Cohesion: 0.29
Nodes (8): steps, verify, if, run, uses, runs-on, steps, timeout-minutes

### Community 34 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 35 - "with"
Cohesion: 0.25
Nodes (8): with, cache, fetch-depth, name, node-version, path, retention-days, version

### Community 36 - "e2e"
Cohesion: 0.29
Nodes (7): runs-on, services, timeout-minutes, e2e, image, ports, mailpit

### Community 37 - "tsconfig.base.json"
Cohesion: 0.29
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 38 - "worker/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 39 - "db/src/index.ts"
Cohesion: 0.25
Nodes (4): Database, DatabaseOptions, Sql, migrationsFolder

### Community 40 - "jobs"
Cohesion: 0.33
Nodes (6): GITHUB_TOKEN, jobs, secret-scan, runs-on, steps, env

### Community 41 - "config/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 42 - "core/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 43 - "board-page.tsx"
Cohesion: 0.33
Nodes (6): BoardPage(), move(), reload(), isOverdue(), priorityKey(), NewIssueDialog()

### Community 44 - "errors.ts"
Cohesion: 0.25
Nodes (5): AppErrorCode, AppErrorOptions, isAppError(), statusByCode, captureError()

### Community 45 - "ui/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 46 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, boundaries, build, db:generate, db:migrate, db:seed, dev, format (+4 more)

### Community 50 - "app-shell.tsx"
Cohesion: 0.43
Nodes (5): WorkspaceLayout(), AppShell(), NavLink(), primaryNav, secondaryNav

### Community 51 - "login/page.tsx"
Cohesion: 0.39
Nodes (6): isRateLimited(), LoginForm(), requestLink(), verifyCode(), LoginPage(), metadata

### Community 52 - "server/trpc.ts"
Cohesion: 0.16
Nodes (20): category, rules, workflowsRouter, appErrorMiddleware, causeOf(), codeMap, createCallerFactory, protectedProcedure (+12 more)

### Community 55 - "@playwright/test"
Cohesion: 0.50
Nodes (3): @playwright/test@1.65.2, hasExternalServer, @playwright/test

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `service.ts`, `issue-detail-panel.tsx`, `context.ts`, `src/projects.ts`, `board-page.tsx`, `lucide-react`, `app/layout.tsx`, `web/package.json`, `next.config.ts`, `app-shell.tsx`, `login/page.tsx`, `issue-list-page.tsx`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08135593220338982 - nodes in this community are weakly interconnected._
- **Why does `drizzle-kit` connect `db/package.json` to `db/src/index.ts`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13157894736842105 - nodes in this community are weakly interconnected._
- **Why does `@testcontainers/postgresql` connect `core/package.json` to `sprint1.integration.test.ts`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `schema.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Should `context.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06483075157773953 - nodes in this community are weakly interconnected._
---

## Project notes (curated)

**Snapshot:** code-only AST extraction. `graphify-out/` is ignored; this report is committed.

### Entry points

| Area | Start here |
|---|---|
| Identity and access | `packages/core/src/authz.ts`, `packages/core/src/auth/service.ts` |
| Projects and issues | `packages/core/src/projects.ts`, `packages/core/src/issues.ts` |
| Query language | `packages/core/src/query/parser.ts`, `packages/core/src/query/sql.ts` |
| Ranks and sprints | `packages/core/src/rank.ts`, `packages/core/src/sprints.ts` |
| Workflow | `packages/core/src/workflows.ts` |
| Persistence | `packages/db/src/schema.ts` |
| Request boundary | `apps/web/src/server/context.ts`, `apps/web/src/server/trpc.ts` |
| Issue views | `apps/web/src/app/(app)/p/[key]` |
| Worker commands | `apps/worker/src/index.ts` |

### Update workflow

```bash
graphify update .                               # after code changes (AST only)
graphify cluster-only . --no-label --no-viz     # at sprint end
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```
