# Graph Report - Vectorize  (2026-12-02)

## Corpus Check

- cluster-only mode — file stats not available

## Summary

- 1157 nodes · 2817 edges · 77 communities (58 shown, 19 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness

- Built from commit: `e09e3bfa`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- service.ts
- issue-detail-panel.tsx
- package.json
- schema.ts
- context.ts
- core/package.json
- editor/package.json
- biome.json
- postgres
- db/package.json
- next
- sprint1.integration.test.ts
- config/package.json
- next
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
- lucide-react
- ui/page.tsx
- core/src/index.ts
- src/sprints.ts
- IssueDetailPanel
- ci.yml
- steps
- postgres
- with
- e2e
- tsconfig.base.json
- worker/tsconfig.json
- src/comments.ts
- jobs
- config/tsconfig.json
- core/tsconfig.json
- AppError
- dependencies
- ui/tsconfig.json
- scripts
- verify/page.tsx
- seed.ts
- rank.ts
- src/notifications.ts
- board-page.tsx
- cx.ts
- pnpm-workspace.yaml
- @playwright/test
- scripts
- engines
- @app/config@workspace:*
- @app/core@workspace:*
- transaction.ts
- @dnd-kit/sortable
- @dnd-kit/utilities
- editor/tsconfig.json
- react-dom@19.3.1
- @tanstack/react-virtual
- @trpc/server
- @app/db@workspace:*
- app/layout.tsx
- healthz/route.ts
- NotificationsPage
- db/src/index.ts
- @app/ui@workspace:*
- dotenv@18.0.10
- zod@4.6.7

## God Nodes (most connected - your core abstractions)

1. `AppError` - 77 edges
2. `newId()` - 31 edges
3. `next` - 31 edges
4. `next-intl` - 26 edges
5. `getDb()` - 24 edges
6. `IssueListPage()` - 23 edges
7. `IssueDetailPanel()` - 23 edges
8. `resolveProjectContext()` - 22 edges
9. `updateIssue()` - 20 edges
10. `createIssue()` - 19 edges

## Surprising Connections (you probably didn't know these)

- `ProfileSettingsPage()` --calls--> `listSessions()` [EXTRACTED]
  apps/web/src/app/(app)/settings/profile/page.tsx → packages/core/src/auth/service.ts
- `RichEditor()` --calls--> `docFromText()` [EXTRACTED]
  apps/web/src/components/rich-editor.tsx → packages/editor/src/convert.ts
- `updateQuery()` --calls--> `parseQuery()` [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `IssueListPage()` --calls--> `parseQuery()` [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `IssueListPage()` --calls--> `serializeQuery()` [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts

## Import Cycles

- None detected.

## Communities (77 total, 19 thin omitted)

### Community 0 - "service.ts"

Cohesion: 0.08
Nodes (49): Context, deliverEmail(), getTransporter(), authRouter, codeInput, emailInput, finishLogin(), scheduleLoginEmail() (+41 more)

### Community 1 - "issue-detail-panel.tsx"

Cohesion: 0.15
Nodes (20): Destination, CommentRow, IssuePriority, IssueType, LinkType, Patch, IssuePriority, IssueType (+12 more)

### Community 2 - "package.json"

Cohesion: 0.13
Nodes (19): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3, vitest@5.1.2 (+11 more)

### Community 3 - "schema.ts"

Cohesion: 0.06
Nodes (32): attachments, bytea, citext, comments, entityLinks, inet, issueKeyAliases, issueLinks (+24 more)

### Community 4 - "context.ts"

Cohesion: 0.06
Nodes (63): dynamic, GET(), ProjectEvent, handler(), dynamic, PageProps, ProjectBacklogPage(), dynamic (+55 more)

### Community 5 - "core/package.json"

Cohesion: 0.08
Nodes (30): dependencies, @app/db@workspace:_, @app/editor@workspace:_, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2 (+22 more)

### Community 6 - "editor/package.json"

Cohesion: 0.06
Nodes (44): dependencies, @tiptap/core@3.35.1, @tiptap/extension-highlight@3.35.1, @tiptap/extension-image@3.35.1, @tiptap/extension-placeholder@3.35.1, @tiptap/extension-task-item@3.35.1, @tiptap/extension-task-list@3.35.1, @tiptap/starter-kit@3.35.1 (+36 more)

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

Cohesion: 0.21
Nodes (12): baseSettings, createUser(), insertTestIssue(), makeIssue(), request(), settings(), setupIssueProject(), verifyCode() (+4 more)

### Community 12 - "config/package.json"

Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 13 - "next"

Cohesion: 0.16
Nodes (17): NotificationRow, StatusCategory, WorkflowStatus, WorkflowTransition, DeletedIssue, SessionRow, isRateLimited(), LoginForm() (+9 more)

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
Nodes (24): dependencies, @app/core@workspace:_, @app/db@workspace:_, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, tsx@4.23.15, @types/node@26.6.11 (+16 more)

### Community 18 - "parser.ts"

Cohesion: 0.09
Nodes (39): updateQuery(), dateFields, equalityFields, fieldSet, isFieldOperator(), IssueQuery, isWhitespace(), orderedFields (+31 more)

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

Cohesion: 0.13
Nodes (20): load(), Cursor, formatDate(), GroupKey, isOverdue(), IssueListPage(), applyQuery(), inlineStatus() (+12 more)

### Community 23 - "env"

Cohesion: 0.20
Nodes (10): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+2 more)

### Community 24 - "src/issues.ts"

Cohesion: 0.09
Nodes (39): createInput, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail(), updateInput (+31 more)

### Community 25 - "src/projects.ts"

Cohesion: 0.17
Nodes (20): CreateProjectForm(), onNameChange(), WorkflowId, defaultRoleForAccess(), normalizeProjectKey(), PROJECT_KEY_PATTERN, ProjectAccess, ProjectKeyError (+12 more)

### Community 26 - "db/src/index.ts"

Cohesion: 0.34
Nodes (13): COMMANDS, createAdmin(), databaseUrl(), main(), migrate(), printHelp(), purgeTrash(), rebalanceProjectRanks() (+5 more)

### Community 27 - "lucide-react"

Cohesion: 0.17
Nodes (7): WorkspaceLayout(), AppShell(), NavLink(), primaryNav, secondaryNav, NotificationBell(), lucide-react

### Community 28 - "ui/page.tsx"

Cohesion: 0.33
Nodes (4): accentTokens, neutralTokens, semanticTokens, typeRows

### Community 29 - "core/src/index.ts"

Cohesion: 0.16
Nodes (27): category, rules, workflowsRouter, IssueEventInput, projectInitialStatusName(), chooseTransition(), createStatus(), deleteStatus() (+19 more)

### Community 30 - "src/sprints.ts"

Cohesion: 0.12
Nodes (26): isoDate, sprintsRouter, appErrorMiddleware, causeOf(), codeMap, createCallerFactory, protectedProcedure, publicProcedure (+18 more)

### Community 31 - "IssueDetailPanel"

Cohesion: 0.12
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

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 38 - "worker/tsconfig.json"

Cohesion: 0.29
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 39 - "src/comments.ts"

Cohesion: 0.20
Nodes (24): commentsRouter, createComment(), deleteComment(), getWatchState(), listComments(), ReadExecutor, requireCommentAccess(), unwatchIssue() (+16 more)

### Community 40 - "jobs"

Cohesion: 0.33
Nodes (6): GITHUB_TOKEN, jobs, secret-scan, runs-on, steps, env

### Community 41 - "config/tsconfig.json"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 42 - "core/tsconfig.json"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 43 - "AppError"

Cohesion: 0.11
Nodes (25): requireProjectAccess(), requireProjectView(), filtersRouter, Action, adminActions, assertCan(), editorActions, effectiveRole() (+17 more)

### Community 44 - "dependencies"

Cohesion: 0.12
Nodes (16): dependencies, @app/editor@workspace:*, @dnd-kit/core@6.3.1, lucide-react@1.86.0, next@16.4.6, next-intl@4.16.2, nodemailer@10.6.3, react@19.3.1 (+8 more)

### Community 45 - "ui/tsconfig.json"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 46 - "scripts"

Cohesion: 0.15
Nodes (13): scripts, boundaries, build, db:generate, db:migrate, db:seed, db:seed:large, dev (+5 more)

### Community 47 - "verify/page.tsx"

Cohesion: 0.32
Nodes (6): dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm(), peekLoginToken()

### Community 49 - "seed.ts"

Cohesion: 0.17
Nodes (12): nextConfig, withNextIntl, loadRootEnv(), memberships, projects, statuses, transitions, users (+4 more)

### Community 50 - "rank.ts"

Cohesion: 0.39
Nodes (9): moveIssue(), BASE, generateKeyBetween(), generateNKeysBetween(), isValidRank(), nextRankForProject(), rankToValue(), rebalanceRanks() (+1 more)

### Community 51 - "src/notifications.ts"

Cohesion: 0.42
Nodes (7): notificationsRouter, listNotifications(), markAllNotificationsRead(), markNotificationRead(), unreadNotificationCount(), notifications, watchers

### Community 52 - "board-page.tsx"

Cohesion: 0.21
Nodes (9): BoardCard(), BoardColumn(), BoardPage(), move(), onDragEnd(), reload(), isOverdue(), priorityKey() (+1 more)

### Community 55 - "@playwright/test"

Cohesion: 0.50
Nodes (3): @playwright/test@1.65.2, hasExternalServer, @playwright/test

### Community 57 - "scripts"

Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

### Community 59 - "@app/config@workspace:*"

Cohesion: 0.33
Nodes (4): @app/config@workspace:*, postgres@4.2.0, @app/config, postgres

### Community 61 - "transaction.ts"

Cohesion: 0.29
Nodes (6): RateLimitInput, RateLimitResult, Transaction, TransactionCallback, withTransaction(), rateLimits

### Community 64 - "editor/tsconfig.json"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 72 - "db/src/index.ts"

Cohesion: 0.25
Nodes (4): Database, DatabaseOptions, Sql, migrationsFolder

## Knowledge Gaps

- **19 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `service.ts`, `issue-detail-panel.tsx`, `context.ts`, `app/layout.tsx`, `healthz/route.ts`, `next`, `dependencies`, `verify/page.tsx`, `web/package.json`, `seed.ts`, `issue-list-page.tsx`, `src/projects.ts`, `lucide-react`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07923497267759563 - nodes in this community are weakly interconnected._
- **Why does `@testcontainers/postgresql` connect `core/package.json` to `sprint1.integration.test.ts`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **Should `issue-detail-panel.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1452991452991453 - nodes in this community are weakly interconnected._
- **Why does `drizzle-kit` connect `db/package.json` to `seed.ts`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13157894736842105 - nodes in this community are weakly interconnected._
- **Should `schema.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06060606060606061 - nodes in this community are weakly interconnected._

---

## Project notes (curated)

**Snapshot:** code-only AST extraction. `graphify-out/` is ignored; this report is committed.

### Entry points

| Area                       | Start here                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| Identity and access        | `packages/core/src/authz.ts`, `packages/core/src/auth/service.ts`                          |
| Projects and issues        | `packages/core/src/projects.ts`, `packages/core/src/issues.ts`                             |
| Comments and notifications | `packages/core/src/comments.ts`, `packages/core/src/notifications.ts`                      |
| Editor                     | `packages/editor/src/schema.ts`, `packages/editor/src/convert.ts`                          |
| Query language             | `packages/core/src/query/parser.ts`, `packages/core/src/query/sql.ts`                      |
| Ranks, sprints, events     | `packages/core/src/rank.ts`, `packages/core/src/sprints.ts`, `packages/core/src/events.ts` |
| Persistence                | `packages/db/src/schema.ts`                                                                |
| Issue views                | `apps/web/src/app/(app)/p/[key]`                                                           |
| SSE                        | `apps/web/src/app/api/events/route.ts`, `apps/web/src/lib/use-project-events.ts`           |

### Update workflow

```bash
graphify update .                               # after code changes (AST only)
graphify cluster-only . --no-label --no-viz     # at sprint end
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```
