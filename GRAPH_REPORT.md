# Graph Report - Vectorize  (2026-12-02)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 1227 nodes · 3020 edges · 81 communities (63 shown, 18 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 8 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2e9cbbfb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- service.ts
- issue-detail-panel.tsx
- package.json
- schema.ts
- getDb
- core/package.json
- editor/package.json
- biome.json
- postgres
- db/package.json
- context.ts
- db.ts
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
- upload/route.ts
- src/sprints.ts
- IssueDetailPanel
- ci.yml
- steps
- postgres
- with
- e2e
- tsconfig.base.json
- worker/tsconfig.json
- editor/src/index.ts
- jobs
- config/tsconfig.json
- core/tsconfig.json
- src/env.ts
- dependencies
- ui/tsconfig.json
- scripts
- convert.ts
- seed.ts
- login-form.tsx
- devDependencies
- board-page.tsx
- cx.ts
- pnpm-workspace.yaml
- @playwright/test
- scripts
- @axe-core/playwright
- postgres@4.2.0
- @app/core@workspace:*
- editor/src/schema.ts
- check-licenses.mjs
- BacklogPage
- editor/tsconfig.json
- react-dom@19.3.1
- @tanstack/react-virtual
- @trpc/server
- @app/db@workspace:*
- WorkflowEditor
- TrashPage
- scripts
- migrate.ts
- @app/config@workspace:*
- dotenv@18.0.10
- @dnd-kit/core
- file-type
- isomorphic-dompurify
- nodemailer@10.6.3
- @tiptap/react

## God Nodes (most connected - your core abstractions)
1. `AppError` - 79 edges
2. `newId()` - 35 edges
3. `next` - 33 edges
4. `getDb()` - 28 edges
5. `IssueDetailPanel()` - 26 edges
6. `next-intl` - 26 edges
7. `resolveProjectContext()` - 24 edges
8. `IssueListPage()` - 23 edges
9. `updateIssue()` - 21 edges
10. `getSessionAuth()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `updateQuery()` --calls--> `parseQuery()`  [EXTRACTED]
  apps/web/src/app/(app)/p/[key]/list/issue-list-page.tsx → packages/core/src/query/parser.ts
- `requireProjectAccess()` --calls--> `AppError`  [EXTRACTED]
  apps/web/src/server/access.ts → packages/core/src/errors.ts
- `ProfileSettingsPage()` --calls--> `listSessions()`  [EXTRACTED]
  apps/web/src/app/(app)/settings/profile/page.tsx → packages/core/src/auth/service.ts
- `VerifyPage()` --calls--> `peekLoginToken()`  [EXTRACTED]
  apps/web/src/app/login/verify/page.tsx → packages/core/src/auth/service.ts
- `createContext()` --calls--> `resolveSession()`  [EXTRACTED]
  apps/web/src/server/context.ts → packages/core/src/auth/service.ts

## Import Cycles
- None detected.

## Communities (81 total, 18 thin omitted)

### Community 0 - "service.ts"
Cohesion: 0.06
Nodes (72): Context, deliverEmail(), getTransporter(), authRouter, codeInput, emailInput, finishLogin(), scheduleLoginEmail() (+64 more)

### Community 1 - "issue-detail-panel.tsx"
Cohesion: 0.18
Nodes (16): Destination, Cursor, GroupKey, SortKey, IssuePriority, IssueType, NewIssueDialog(), IssueRow (+8 more)

### Community 2 - "package.json"
Cohesion: 0.13
Nodes (19): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3, vitest@5.1.2 (+11 more)

### Community 3 - "schema.ts"
Cohesion: 0.06
Nodes (31): attachments, bytea, citext, comments, inet, issueKeyAliases, issueLinks, issuePriority (+23 more)

### Community 4 - "getDb"
Cohesion: 0.17
Nodes (30): dynamic, PageProps, ProjectBacklogPage(), dynamic, PageProps, ProjectBoardPage(), dynamic, PageProps (+22 more)

### Community 5 - "core/package.json"
Cohesion: 0.08
Nodes (30): dependencies, @app/db@workspace:*, @app/editor@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2 (+22 more)

### Community 6 - "editor/package.json"
Cohesion: 0.12
Nodes (22): dependencies, @tiptap/core@3.35.1, @tiptap/extension-highlight@3.35.1, @tiptap/extension-image@3.35.1, @tiptap/extension-placeholder@3.35.1, @tiptap/extension-table@3.35.1, @tiptap/extension-task-item@3.35.1, @tiptap/extension-task-list@3.35.1 (+14 more)

### Community 7 - "biome.json"
Cohesion: 0.09
Nodes (22): files, includes, formatter, enabled, indentStyle, indentWidth, lineWidth, quoteStyle (+14 more)

### Community 8 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 9 - "db/package.json"
Cohesion: 0.07
Nodes (37): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+29 more)

### Community 10 - "context.ts"
Cohesion: 0.15
Nodes (9): handler(), isLocale(), Locale, LOCALE_COOKIE_NAME, locales, AuthContext, clientIp(), createContext() (+1 more)

### Community 11 - "db.ts"
Cohesion: 0.15
Nodes (18): dynamic, GET(), ProjectEvent, NewProjectDialog(), dynamic, ProjectsPage(), LocaleSelector(), dynamic (+10 more)

### Community 12 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 13 - "next"
Cohesion: 0.08
Nodes (19): dynamic, NotificationRow, NotificationsPage(), StatusCategory, WorkflowStatus, WorkflowTransition, DeletedIssue, SessionRow (+11 more)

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
Cohesion: 0.09
Nodes (30): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, drizzle-orm@0.45.4, nodemailer@10.6.3, uuidv7@1.2.1, devDependencies (+22 more)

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

### Community 22 - "issue-list-page.tsx"
Cohesion: 0.15
Nodes (17): load(), formatDate(), isOverdue(), IssueListPage(), applyQuery(), inlineStatus(), inlineUpdate(), onIssueCreated() (+9 more)

### Community 23 - "env"
Cohesion: 0.20
Nodes (10): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+2 more)

### Community 24 - "src/issues.ts"
Cohesion: 0.06
Nodes (107): commentsRouter, createInput, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail() (+99 more)

### Community 25 - "src/projects.ts"
Cohesion: 0.07
Nodes (37): CreateProjectForm(), onNameChange(), WorkflowId, Action, adminActions, editorActions, effectiveRole(), highestRole() (+29 more)

### Community 26 - "db/src/index.ts"
Cohesion: 0.27
Nodes (16): COMMANDS, createAdmin(), databaseUrl(), main(), migrate(), printHelp(), purgeTrash(), rebalanceProjectRanks() (+8 more)

### Community 27 - "lucide-react"
Cohesion: 0.17
Nodes (7): WorkspaceLayout(), AppShell(), NavLink(), primaryNav, secondaryNav, NotificationBell(), lucide-react

### Community 28 - "ui/page.tsx"
Cohesion: 0.33
Nodes (4): accentTokens, neutralTokens, semanticTokens, typeRows

### Community 29 - "upload/route.ts"
Cohesion: 0.19
Nodes (12): dynamic, GET(), parseRange(), RouteProps, dynamic, POST(), contentDisposition(), readStoredBuffer() (+4 more)

### Community 30 - "src/sprints.ts"
Cohesion: 0.09
Nodes (38): requireProjectAccess(), requireProjectView(), attachmentsRouter, filtersRouter, notificationsRouter, isoDate, sprintsRouter, category (+30 more)

### Community 31 - "IssueDetailPanel"
Cohesion: 0.09
Nodes (15): AttachmentRow, CommentRow, formatBytes(), formatDateTime(), isConflict(), IssueDetailPanel(), addLabel(), save() (+7 more)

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

### Community 39 - "editor/src/index.ts"
Cohesion: 0.26
Nodes (7): RichContent(), RichEditor(), docFromText(), fromMarkdown(), editorExtensions, EditorValidationError, schema

### Community 40 - "jobs"
Cohesion: 0.33
Nodes (6): GITHUB_TOKEN, jobs, secret-scan, runs-on, steps, env

### Community 41 - "config/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 42 - "core/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 43 - "src/env.ts"
Cohesion: 0.24
Nodes (9): booleanFromEnv, commaList, Env, envSchema, isProduction(), optionalEmail, optionalString, parseEnv() (+1 more)

### Community 44 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, @app/editor@workspace:*, @app/ui@workspace:*, @dnd-kit/sortable@10.0.0, @dnd-kit/utilities@3.2.2, lucide-react@1.86.0, next@16.4.6, next-intl@4.16.2 (+10 more)

### Community 45 - "ui/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 46 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, boundaries, build, db:generate, db:migrate, db:seed, db:seed:large, dev (+6 more)

### Community 47 - "convert.ts"
Cohesion: 0.24
Nodes (10): blockMarkdown(), blockTypes, doubleBreakTypes, EditorReference, extractReferences(), visit(), inlineMarkdown(), markText() (+2 more)

### Community 49 - "seed.ts"
Cohesion: 0.24
Nodes (9): DatabaseOptions, loadRootEnv(), memberships, statuses, transitions, BASE, rankFor(), seedLarge() (+1 more)

### Community 50 - "login-form.tsx"
Cohesion: 0.33
Nodes (7): isRateLimited(), LoginForm(), requestLink(), verifyCode(), LoginPage(), metadata, @trpc/client

### Community 51 - "devDependencies"
Cohesion: 0.22
Nodes (9): devDependencies, @tiptap/html@3.35.1, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, @tiptap/html, @types/node, typescript (+1 more)

### Community 52 - "board-page.tsx"
Cohesion: 0.31
Nodes (8): BoardCard(), BoardColumn(), BoardPage(), move(), onDragEnd(), reload(), isOverdue(), priorityKey()

### Community 55 - "@playwright/test"
Cohesion: 0.50
Nodes (3): @playwright/test@1.65.2, hasExternalServer, @playwright/test

### Community 57 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

### Community 58 - "@axe-core/playwright"
Cohesion: 0.33
Nodes (4): @axe-core/playwright@4.14.1, engines, node, @axe-core/playwright

### Community 59 - "postgres@4.2.0"
Cohesion: 0.33
Nodes (4): postgres@4.2.0, @tiptap/core@3.35.1, postgres, @tiptap/core

### Community 61 - "editor/src/schema.ts"
Cohesion: 0.25
Nodes (7): Attachment, Callout, IssueReference, Mention, PageLink, Toggle, UnsupportedMacro

### Community 62 - "check-licenses.mjs"
Cohesion: 0.40
Nodes (3): blocked, data, raw

### Community 63 - "BacklogPage"
Cohesion: 0.83
Nodes (4): BacklogPage(), moveIssue(), reload(), run()

### Community 64 - "editor/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 69 - "WorkflowEditor"
Cohesion: 1.00
Nodes (3): WorkflowEditor(), reload(), run()

### Community 71 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, test, typecheck

### Community 72 - "migrate.ts"
Cohesion: 0.20
Nodes (3): nextConfig, withNextIntl, migrationsFolder

## Knowledge Gaps
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `service.ts`, `issue-detail-panel.tsx`, `getDb`, `migrate.ts`, `context.ts`, `db.ts`, `dependencies`, `web/package.json`, `login-form.tsx`, `src/projects.ts`, `lucide-react`, `upload/route.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Should `service.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.060527825588066554 - nodes in this community are weakly interconnected._
- **Why does `next-intl` connect `next` to `issue-detail-panel.tsx`, `editor/src/index.ts`, `migrate.ts`, `context.ts`, `db.ts`, `dependencies`, `web/package.json`, `login-form.tsx`, `src/projects.ts`, `lucide-react`, `IssueDetailPanel`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13157894736842105 - nodes in this community are weakly interconnected._
- **Why does `drizzle-kit` connect `db/package.json` to `seed.ts`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `schema.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0625 - nodes in this community are weakly interconnected._
- **Should `core/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08387096774193549 - nodes in this community are weakly interconnected._
---

## Project notes (curated)

**Snapshot:** code-only AST extraction. `graphify-out/` is ignored; this report is committed.

### Entry points

| Area | Start here |
|---|---|
| Identity and access | `packages/core/src/authz.ts`, `packages/core/src/auth/service.ts` |
| Projects and issues | `packages/core/src/projects.ts`, `packages/core/src/issues.ts` |
| Comments, notifications, links | `packages/core/src/comments.ts`, `packages/core/src/notifications.ts`, `packages/core/src/entity-links.ts` |
| Editor | `packages/editor/src/schema.ts`, `packages/editor/src/convert.ts` |
| Files | `apps/web/src/app/api/files`, `apps/web/src/server/files.ts` |
| Query language | `packages/core/src/query/parser.ts`, `packages/core/src/query/sql.ts` |
| Ranks, sprints, events | `packages/core/src/rank.ts`, `packages/core/src/sprints.ts`, `packages/core/src/events.ts` |
| Persistence | `packages/db/src/schema.ts` |
| Issue views | `apps/web/src/app/(app)/p/[key]` |
| SSE | `apps/web/src/app/api/events/route.ts`, `apps/web/src/lib/use-project-events.ts` |

### Update workflow

```bash
graphify update .                               # after code changes (AST only)
graphify cluster-only . --no-label --no-viz     # at sprint end
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```
