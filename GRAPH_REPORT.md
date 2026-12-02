# Graph Report - Vectorize  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1046 nodes · 2482 edges · 69 communities (54 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5fdb7520`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- service.ts
- issue-detail-panel.tsx
- package.json
- schema.ts
- context.ts
- core/package.json
- next-intl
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
- issue-list-page.tsx
- env
- src/issues.ts
- src/projects.ts
- db/src/index.ts
- core/src/index.ts
- ui/page.tsx
- server/trpc.ts
- src/sprints.ts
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
- authz.ts
- dependencies
- ui/tsconfig.json
- scripts
- next
- seed.ts
- lib/trpc.ts
- routers/workflows.ts
- board-page.tsx
- cx.ts
- pnpm-workspace.yaml
- @playwright/test
- scripts
- engines
- @app/config@workspace:*
- @app/core@workspace:*
- @dnd-kit/core
- @dnd-kit/sortable
- @dnd-kit/utilities
- nodemailer
- react-dom@19.3.1
- @tanstack/react-virtual
- @trpc/server

## God Nodes (most connected - your core abstractions)
1. `AppError` - 70 edges
2. `next` - 30 edges
3. `newId()` - 25 edges
4. `getDb()` - 24 edges
5. `IssueListPage()` - 23 edges
6. `next-intl` - 23 edges
7. `resolveProjectContext()` - 20 edges
8. `IssueDetailPanel()` - 18 edges
9. `lucide-react` - 18 edges
10. `listIssues()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `requireProjectAccess()` --calls--> `AppError`  [EXTRACTED]
  apps/web/src/server/access.ts → packages/core/src/errors.ts
- `ProfileSettingsPage()` --calls--> `listSessions()`  [EXTRACTED]
  apps/web/src/app/(app)/settings/profile/page.tsx → packages/core/src/auth/service.ts
- `updateQuery()` --calls--> `parseQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `IssueListPage()` --calls--> `parseQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `IssueListPage()` --calls--> `serializeQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts

## Import Cycles
- None detected.

## Communities (69 total, 15 thin omitted)

### Community 0 - "service.ts"
Cohesion: 0.08
Nodes (48): Context, deliverEmail(), getTransporter(), authRouter, codeInput, emailInput, finishLogin(), scheduleLoginEmail() (+40 more)

### Community 1 - "issue-detail-panel.tsx"
Cohesion: 0.17
Nodes (18): Destination, IssuePriority, IssueType, LinkType, Patch, IssuePriority, IssueType, IssueDetail (+10 more)

### Community 2 - "package.json"
Cohesion: 0.13
Nodes (19): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3, vitest@5.1.2 (+11 more)

### Community 3 - "schema.ts"
Cohesion: 0.07
Nodes (27): bytea, citext, inet, issueKeyAliases, issueLinks, issuePriority, IssuePriority, issueType (+19 more)

### Community 4 - "context.ts"
Cohesion: 0.06
Nodes (67): dynamic, GET(), ProjectEvent, handler(), dynamic, PageProps, ProjectBacklogPage(), dynamic (+59 more)

### Community 5 - "core/package.json"
Cohesion: 0.09
Nodes (28): dependencies, @app/db@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2, @types/node@26.6.11 (+20 more)

### Community 6 - "next-intl"
Cohesion: 0.33
Nodes (7): isRateLimited(), LoginForm(), requestLink(), verifyCode(), LoginPage(), metadata, @trpc/client

### Community 7 - "biome.json"
Cohesion: 0.09
Nodes (22): files, includes, formatter, enabled, indentStyle, indentWidth, lineWidth, quoteStyle (+14 more)

### Community 8 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 9 - "db/package.json"
Cohesion: 0.07
Nodes (36): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+28 more)

### Community 10 - "next"
Cohesion: 0.36
Nodes (4): isLocale(), Locale, LOCALE_COOKIE_NAME, locales

### Community 11 - "sprint1.integration.test.ts"
Cohesion: 0.19
Nodes (13): baseSettings, createUser(), insertTestIssue(), makeIssue(), request(), settings(), setupIssueProject(), verifyCode() (+5 more)

### Community 12 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 13 - "lucide-react"
Cohesion: 0.15
Nodes (6): WorkspaceLayout(), AppShell(), NavLink(), primaryNav, secondaryNav, lucide-react

### Community 14 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution (+8 more)

### Community 15 - "tasks"
Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, globalPassThroughEnv, $schema, tasks, build (+6 more)

### Community 16 - "web/package.json"
Cohesion: 0.14
Nodes (19): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/react@19.3.3, @types/react-dom@19.3.0, typescript@5.9.3 (+11 more)

### Community 17 - "worker/package.json"
Cohesion: 0.10
Nodes (24): dependencies, @app/core@workspace:*, @app/db@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, tsx@4.23.15, @types/node@26.6.11 (+16 more)

### Community 18 - "parser.ts"
Cohesion: 0.09
Nodes (38): updateQuery(), dateFields, equalityFields, fieldSet, isFieldOperator(), IssueQuery, isWhitespace(), orderedFields (+30 more)

### Community 19 - "sprint1.spec.ts"
Cohesion: 0.23
Nodes (10): beginLogin(), escapeRegExp(), LoginMail, MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, parseLoginMail() (+2 more)

### Community 20 - "ui/package.json"
Cohesion: 0.16
Nodes (13): devDependencies, @types/node@26.6.11, typescript@5.9.3, exports, ./tokens.css, @types/node, typescript, name (+5 more)

### Community 21 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, incremental, jsx, noEmit, paths, plugins, exclude (+2 more)

### Community 22 - "issue-list-page.tsx"
Cohesion: 0.15
Nodes (19): load(), Cursor, formatDate(), GroupKey, isOverdue(), IssueListPage(), applyQuery(), inlineStatus() (+11 more)

### Community 23 - "env"
Cohesion: 0.20
Nodes (10): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+2 more)

### Community 24 - "src/issues.ts"
Cohesion: 0.12
Nodes (47): createInput, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail(), updateInput (+39 more)

### Community 25 - "src/projects.ts"
Cohesion: 0.14
Nodes (22): CreateProjectForm(), onNameChange(), NewProjectDialog(), WorkflowId, defaultRoleForAccess(), normalizeProjectKey(), PROJECT_KEY_PATTERN, ProjectAccess (+14 more)

### Community 26 - "db/src/index.ts"
Cohesion: 0.34
Nodes (13): COMMANDS, createAdmin(), databaseUrl(), main(), migrate(), printHelp(), purgeTrash(), rebalanceProjectRanks() (+5 more)

### Community 27 - "core/src/index.ts"
Cohesion: 0.10
Nodes (30): CreateIssueInput, IssueKey, IssueLinkSummary, IssueListItem, ListIssuesInput, UpdateIssueInput, projectInitialStatusName(), RateLimitInput (+22 more)

### Community 28 - "ui/page.tsx"
Cohesion: 0.33
Nodes (4): accentTokens, neutralTokens, semanticTokens, typeRows

### Community 29 - "server/trpc.ts"
Cohesion: 0.18
Nodes (15): filtersRouter, appErrorMiddleware, causeOf(), codeMap, createCallerFactory, protectedProcedure, publicProcedure, requireAuth (+7 more)

### Community 30 - "src/sprints.ts"
Cohesion: 0.32
Nodes (12): isoDate, sprintsRouter, newId(), addDays(), completeSprint(), createSprint(), deleteSprint(), recordSprintSnapshot() (+4 more)

### Community 31 - "IssueDetailPanel"
Cohesion: 0.15
Nodes (10): BacklogPage(), moveIssue(), reload(), run(), formatDateTime(), isConflict(), IssueDetailPanel(), addLabel() (+2 more)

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
Cohesion: 0.18
Nodes (7): IssueEventInput, ProjectEvent, Database, DatabaseOptions, Sql, migrationsFolder, issueEvents

### Community 40 - "jobs"
Cohesion: 0.33
Nodes (6): GITHUB_TOKEN, jobs, secret-scan, runs-on, steps, env

### Community 41 - "config/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 42 - "core/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 43 - "authz.ts"
Cohesion: 0.12
Nodes (14): Action, adminActions, editorActions, effectiveRole(), highestRole(), ResourceContext, ResourceKind, Role (+6 more)

### Community 44 - "dependencies"
Cohesion: 0.12
Nodes (16): dependencies, @app/db@workspace:*, @app/ui@workspace:*, dotenv@18.0.10, lucide-react@1.86.0, next@16.4.6, next-intl@4.16.2, postgres@4.2.0 (+8 more)

### Community 45 - "ui/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 46 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, boundaries, build, db:generate, db:migrate, db:seed, db:seed:large, dev (+5 more)

### Community 47 - "next"
Cohesion: 0.13
Nodes (10): dynamic, metadata, dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm(), peekLoginToken() (+2 more)

### Community 49 - "seed.ts"
Cohesion: 0.16
Nodes (13): nextConfig, withNextIntl, loadRootEnv(), issues, memberships, projects, statuses, transitions (+5 more)

### Community 50 - "lib/trpc.ts"
Cohesion: 0.21
Nodes (8): StatusCategory, WorkflowStatus, WorkflowTransition, DeletedIssue, SessionRow, trpc, appRouter, AppRouter

### Community 51 - "routers/workflows.ts"
Cohesion: 0.28
Nodes (13): requireProjectAccess(), requireProjectView(), category, rules, workflowsRouter, assertCan(), createStatus(), deleteStatus() (+5 more)

### Community 52 - "board-page.tsx"
Cohesion: 0.21
Nodes (9): BoardCard(), BoardColumn(), BoardPage(), move(), onDragEnd(), reload(), isOverdue(), priorityKey() (+1 more)

### Community 55 - "@playwright/test"
Cohesion: 0.50
Nodes (3): @playwright/test@1.65.2, hasExternalServer, @playwright/test

### Community 57 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

## Knowledge Gaps
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `service.ts`, `issue-detail-panel.tsx`, `context.ts`, `next-intl`, `next`, `dependencies`, `lucide-react`, `web/package.json`, `seed.ts`, `lib/trpc.ts`, `issue-list-page.tsx`, `src/projects.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08469449485783424 - nodes in this community are weakly interconnected._
- **Why does `drizzle-kit` connect `db/package.json` to `seed.ts`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13157894736842105 - nodes in this community are weakly interconnected._
- **Why does `@testcontainers/postgresql` connect `core/package.json` to `sprint1.integration.test.ts`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `schema.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Should `context.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.056578947368421055 - nodes in this community are weakly interconnected._
---

## Project notes (curated)

**Snapshot:** code-only AST extraction. `graphify-out/` is ignored; this report is committed.

### Entry points

| Area | Start here |
|---|---|
| Identity and access | `packages/core/src/authz.ts`, `packages/core/src/auth/service.ts` |
| Projects and issues | `packages/core/src/projects.ts`, `packages/core/src/issues.ts` |
| Query language | `packages/core/src/query/parser.ts`, `packages/core/src/query/sql.ts` |
| Ranks, sprints, events | `packages/core/src/rank.ts`, `packages/core/src/sprints.ts`, `packages/core/src/events.ts` |
| Labels and filters | `packages/core/src/labels.ts`, `packages/core/src/filters.ts` |
| Workflow | `packages/core/src/workflows.ts` |
| Persistence | `packages/db/src/schema.ts` |
| Request boundary | `apps/web/src/server/context.ts`, `apps/web/src/server/trpc.ts` |
| Issue views | `apps/web/src/app/(app)/p/[key]` |
| SSE | `apps/web/src/app/api/events/route.ts`, `apps/web/src/lib/use-project-events.ts` |
| Worker commands | `apps/worker/src/index.ts` |

### Update workflow

```bash
graphify update .                               # after code changes (AST only)
graphify cluster-only . --no-label --no-viz     # at sprint end
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```
