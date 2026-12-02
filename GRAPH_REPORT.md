# Graph Report - Vectorize  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 975 nodes · 1989 edges · 62 communities (54 shown, 8 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7a293850`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- service.ts
- server/trpc.ts
- package.json
- schema.ts
- context.ts
- core/package.json
- src/projects.ts
- biome.json
- postgres
- db/package.json
- next-intl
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
- routers/issues.ts
- core/src/index.ts
- db/src/index.ts
- next
- ui/page.tsx
- authz.ts
- issue-list-page.tsx
- verify/page.tsx
- ci.yml
- steps
- postgres
- with
- e2e
- tsconfig.base.json
- worker/tsconfig.json
- rate-limit.ts
- jobs
- config/tsconfig.json
- core/tsconfig.json
- src/issues.ts
- devDependencies
- ui/tsconfig.json
- scripts
- app/layout.tsx
- routers/projects.ts
- app-shell.tsx
- login/page.tsx
- server/trpc.ts
- cx.ts
- pnpm-workspace.yaml
- @playwright/test
- AppError
- engines
- seed.ts
- scripts
- healthz/route.ts

## God Nodes (most connected - your core abstractions)
1. `AppError` - 49 edges
2. `next` - 24 edges
3. `IssueListPage()` - 20 edges
4. `next-intl` - 20 edges
5. `newId()` - 17 edges
6. `getDb()` - 16 edges
7. `compilerOptions` - 16 edges
8. `parseQuery()` - 15 edges
9. `lucide-react` - 15 edges
10. `requestLogin()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `updateQuery()` --calls--> `parseQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `requireProjectAccess()` --calls--> `AppError`  [EXTRACTED]
  apps/web/src/server/access.ts → packages/core/src/errors.ts
- `ProfileSettingsPage()` --calls--> `listSessions()`  [EXTRACTED]
  apps/web/src/app/(app)/settings/profile/page.tsx → packages/core/src/auth/service.ts
- `VerifyPage()` --calls--> `peekLoginToken()`  [EXTRACTED]
  apps/web/src/app/login/verify/page.tsx → packages/core/src/auth/service.ts
- `WorkflowSettingsPage()` --calls--> `listWorkflow()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/settings/workflow/page.tsx → packages/core/src/workflows.ts

## Import Cycles
- None detected.

## Communities (62 total, 8 thin omitted)

### Community 0 - "service.ts"
Cohesion: 0.08
Nodes (58): Context, deliverEmail(), getTransporter(), authRouter, codeInput, emailInput, finishLogin(), scheduleLoginEmail() (+50 more)

### Community 1 - "server/trpc.ts"
Cohesion: 0.36
Nodes (10): category, rules, workflowsRouter, createStatus(), deleteStatus(), listWorkflow(), requireWorkflowAccess(), setInitialStatus() (+2 more)

### Community 2 - "package.json"
Cohesion: 0.13
Nodes (19): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3, vitest@5.1.2 (+11 more)

### Community 3 - "schema.ts"
Cohesion: 0.06
Nodes (31): bytea, citext, inet, issueKeyAliases, issueLabels, issueLinks, issuePriority, IssuePriority (+23 more)

### Community 4 - "context.ts"
Cohesion: 0.07
Nodes (43): handler(), dynamic, PageProps, ProjectListPage(), dynamic, PageProps, WorkflowSettingsPage(), WorkflowEditor() (+35 more)

### Community 5 - "core/package.json"
Cohesion: 0.09
Nodes (28): dependencies, @app/db@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2, @types/node@26.6.11 (+20 more)

### Community 6 - "src/projects.ts"
Cohesion: 0.15
Nodes (21): CreateProjectForm(), onNameChange(), defaultRoleForAccess(), normalizeProjectKey(), PROJECT_KEY_PATTERN, ProjectAccess, ProjectKeyError, projectKeyError() (+13 more)

### Community 7 - "biome.json"
Cohesion: 0.09
Nodes (22): files, includes, formatter, enabled, indentStyle, indentWidth, lineWidth, quoteStyle (+14 more)

### Community 8 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 9 - "db/package.json"
Cohesion: 0.07
Nodes (35): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+27 more)

### Community 10 - "next-intl"
Cohesion: 0.23
Nodes (12): IssuePriority, IssueType, StatusCategory, WorkflowStatus, WorkflowTransition, WorkflowId, SessionRow, trpc (+4 more)

### Community 11 - "sprint1.integration.test.ts"
Cohesion: 0.05
Nodes (7): baseSettings, createUser(), request(), settings(), setupIssueProject(), verifyCode(), verifyToken()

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
Cohesion: 0.10
Nodes (27): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/ui@workspace:*, dotenv@18.0.10, next@16.4.6, next-intl@4.16.2 (+19 more)

### Community 17 - "worker/package.json"
Cohesion: 0.12
Nodes (20): dependencies, @app/db@workspace:*, uuidv7@1.2.1, devDependencies, tsx@4.23.15, @types/node@26.6.11, typescript@5.9.3, @app/db (+12 more)

### Community 18 - "parser.ts"
Cohesion: 0.10
Nodes (37): dateFields, equalityFields, fieldSet, isFieldOperator(), IssueQuery, isWhitespace(), orderedFields, parseQuery() (+29 more)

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
Cohesion: 0.42
Nodes (6): filtersRouter, createSavedFilter(), deleteSavedFilter(), listSavedFilters(), newId(), savedFilters

### Community 23 - "env"
Cohesion: 0.20
Nodes (10): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+2 more)

### Community 24 - "routers/issues.ts"
Cohesion: 0.19
Nodes (17): createInput, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail(), updateInput (+9 more)

### Community 25 - "core/src/index.ts"
Cohesion: 0.12
Nodes (17): projectInitialStatusName(), chooseTransition(), initialStatusName(), resolvedAtForMove(), TransitionChoice, transitionIssue(), TransitionIssueInput, TransitionIssueResult (+9 more)

### Community 26 - "db/src/index.ts"
Cohesion: 0.22
Nodes (14): COMMANDS, createAdmin(), databaseUrl(), main(), migrate(), printHelp(), startWorker(), createDatabase() (+6 more)

### Community 27 - "next"
Cohesion: 0.36
Nodes (4): isLocale(), Locale, LOCALE_COOKIE_NAME, locales

### Community 28 - "ui/page.tsx"
Cohesion: 0.33
Nodes (4): accentTokens, neutralTokens, semanticTokens, typeRows

### Community 29 - "authz.ts"
Cohesion: 0.20
Nodes (10): Action, adminActions, assertCan(), editorActions, effectiveRole(), highestRole(), ResourceContext, ResourceKind (+2 more)

### Community 30 - "issue-list-page.tsx"
Cohesion: 0.07
Nodes (32): formatDateTime(), isConflict(), IssueDetailPanel(), save(), IssuePriority, IssueType, LinkType, Patch (+24 more)

### Community 31 - "verify/page.tsx"
Cohesion: 0.33
Nodes (5): dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm()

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

### Community 39 - "rate-limit.ts"
Cohesion: 0.18
Nodes (3): nextConfig, withNextIntl, migrationsFolder

### Community 40 - "jobs"
Cohesion: 0.33
Nodes (6): GITHUB_TOKEN, jobs, secret-scan, runs-on, steps, env

### Community 41 - "config/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 42 - "core/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 43 - "src/issues.ts"
Cohesion: 0.11
Nodes (12): CreateIssueInput, formatIssueKey(), getIssueDetail(), hierarchyParents, IssueKey, IssueLinkSummary, IssueListItem, listIssueLinks() (+4 more)

### Community 44 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/react@19.3.3, @types/react-dom@19.3.0, typescript@5.9.3 (+7 more)

### Community 45 - "ui/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 46 - "scripts"
Cohesion: 0.17
Nodes (12): scripts, boundaries, build, db:generate, db:migrate, db:seed, dev, format (+4 more)

### Community 49 - "routers/projects.ts"
Cohesion: 0.29
Nodes (10): requireProjectAccess(), requireProjectView(), createProjectInput, projectsRouter, listProjectLabels(), listProjectMembers(), listProjectSprints(), listProjectStatuses() (+2 more)

### Community 50 - "app-shell.tsx"
Cohesion: 0.43
Nodes (5): WorkspaceLayout(), AppShell(), NavLink(), primaryNav, secondaryNav

### Community 51 - "login/page.tsx"
Cohesion: 0.38
Nodes (6): isRateLimited(), LoginForm(), requestLink(), verifyCode(), LoginPage(), metadata

### Community 52 - "server/trpc.ts"
Cohesion: 0.15
Nodes (15): AppRouter, appErrorMiddleware, causeOf(), codeMap, createCallerFactory, protectedProcedure, publicProcedure, requireAuth (+7 more)

### Community 55 - "@playwright/test"
Cohesion: 0.50
Nodes (3): @playwright/test@1.65.2, hasExternalServer, @playwright/test

### Community 57 - "AppError"
Cohesion: 0.33
Nodes (8): AppError, assertNoParentCycle(), createIssue(), ensureLabels(), ensureParent(), ensureStatus(), updateIssue(), validateHierarchy()

### Community 59 - "seed.ts"
Cohesion: 0.29
Nodes (5): memberships, projects, statuses, transitions, users

### Community 60 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

## Knowledge Gaps
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next-intl` to `service.ts`, `context.ts`, `rate-limit.ts`, `lucide-react`, `app/layout.tsx`, `web/package.json`, `app-shell.tsx`, `login/page.tsx`, `next`, `healthz/route.ts`, `issue-list-page.tsx`, `verify/page.tsx`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08020344287949922 - nodes in this community are weakly interconnected._
- **Why does `drizzle-kit` connect `db/package.json` to `db/src/index.ts`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13157894736842105 - nodes in this community are weakly interconnected._
- **Why does `@testcontainers/postgresql` connect `core/package.json` to `sprint1.integration.test.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `schema.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Should `context.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07043650793650794 - nodes in this community are weakly interconnected._
---

## Project notes (curated)

**Snapshot:** code-only AST extraction. `graphify-out/` is ignored; this report is committed.

### Entry points

| Area | Start here |
|---|---|
| Identity and access | `packages/core/src/authz.ts`, `packages/core/src/auth/service.ts` |
| Projects and issues | `packages/core/src/projects.ts`, `packages/core/src/issues.ts` |
| Query language | `packages/core/src/query/parser.ts`, `packages/core/src/query/sql.ts` |
| Workflow | `packages/core/src/workflows.ts` |
| Persistence | `packages/db/src/schema.ts` |
| Request boundary | `apps/web/src/server/context.ts`, `apps/web/src/server/trpc.ts` |
| Issue UI | `apps/web/src/app/(app)/p/[key]` |
| Workflow UI | `apps/web/src/app/(app)/p/[key]/settings/workflow` |

### Update workflow

```bash
graphify update .                               # after code changes (AST only)
graphify cluster-only . --no-label --no-viz     # at sprint end
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```
