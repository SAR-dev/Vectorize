# Graph Report - Vectorize  (2026-12-04)

## Corpus Check
- 425 files · ~350,787 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: (none) 8, .woff2 4, .example 1)

## Summary
- 3623 nodes · 8993 edges · 188 communities (162 shown, 26 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 144 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5f6ac26c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- worker/src/notifications.ts
- Communities (194 total, 37 thin omitted)
- db/src/issue-types.ts
- mock-db/package.json
- AppError
- newId
- ref_react
- editor/src/index.ts
- service.ts
- auth.ts
- storage.ts
- editor/package.json
- ui/package.json
- with
- custom-field-settings.tsx
- app-shell.tsx
- P1 — credible Jira replacement
- db/package.json
- Increment 2 — Custom fields and issue types (spec)
- core/package.json
- worker/package.json
- utils.ts
- ConfluenceClient
- page-editor.tsx
- (app)/page.tsx
- importers/package.json
- seed.ts
- getDb
- useIssueDetail
- Agent guide
- biome.json
- Page details
- core/src/index.ts
- worker/src/index.ts
- Increment 3 — Functional depth (complete)
- sprint1.integration.test.ts
- timeline-page.tsx
- postgres
- Implementation plan — remaining phases
- scripts
- command-palette.tsx
- web/package.json
- src/imports.ts
- notification-preferences.ts
- package.json
- issue-list-page.tsx
- sql.ts
- adf.ts
- config/package.json
- Jira flow comparison and UI fix list — 2026-12-04
- storage/package.json
- web/package.json
- design-audit.mjs
- issue-full-page.tsx
- newId
- Plan: fix the UI and make the flow Jira-like
- Jira parity acceptance criteria — Increment 1
- getDb
- authz.ts
- theme-provider.tsx
- src/spaces.ts
- UI audit: Jira-style flow and current problems
- FixtureConfluenceSource
- Release guide
- with
- compilerOptions
- Jira parity workflow
- theme-provider.tsx
- docs/package.json
- tasks
- Jira parity workflow
- ui/src/index.ts
- ci.yml
- BacklogPage
- ui/page.tsx
- README.md
- Architecture
- Confluence migration guide
- space-home.tsx
- next
- Codebase audit — 2026-12-03
- workflow/page.tsx
- UI guide — how the interface behaves
- sprint1.spec.ts
- env
- db/src/schema.ts
- issue-inline-fields.tsx
- M2 hardening slice
- sprint5.spec.ts
- landing/page.tsx
- compilerOptions
- Contributing to Vectorize
- Docker deployment
- Vercel deployment
- EmptyState
- reset-db.mjs
- totp.ts
- export/route.ts
- requestLogin
- caddy
- @app/storage@workspace:*
- @dnd-kit/core
- _app.ts
- isomorphic-dompurify
- Sprint 5 — spaces, pages, and the wiki half (closed)
- Known limitations
- @tiptap/html@3.35.1
- scheduler
- volumes
- web
- mock-db/tsconfig.json
- jobs
- Confluence 移行ガイド（日本語）
- Features
- responsive-screenshots.ts
- migrate
- postgres
- UI polish
- env
- src/projects.ts
- getSessionAuth
- Sprint 3 — board, backlog, sprints, ranks
- docker
- postgres
- Findings
- UI polish
- @tiptap/react
- ref_node_fs
- board-page.tsx
- e2e
- tsconfig.base.json
- ui/tsconfig.json
- worker/tsconfig.json
- environment
- ref_node_url
- sw.js
- Environment variables
- core/tsconfig.json
- db/tsconfig.json
- editor/tsconfig.json
- importers/tsconfig.json
- storage/tsconfig.json
- scripts
- healthcheck
- Contributing
- UI flow implementation progress — 2026-12-04
- Mock server
- screenshots.ts
- confluence-import.ts
- screenshots.ts
- fields/page.tsx
- locale-selector.tsx
- src/issues.ts
- backup.sh
- docs/index.md
- pnpm-workspace.yaml
- web/AGENTS.md
- Graph Report - Vectorize  (2026-12-04)
- project-members.tsx
- verify/page.tsx
- mock-db/src/index.ts
- confluence/page.tsx
- IssueWorklogs
- trash/page.tsx
- Sprint 7 — timeline and importer foundation (closed)
- settings-nav.tsx
- LocalStorage
- Sprint 2 — demo, retro, and security review
- mailer.ts
- CLAUDE.md
- .claude/skills/design-system-review/SKILL.md
- .claude/skills/importer-fixture/SKILL.md
- .claude/skills/importer-idempotency/SKILL.md
- .opencode/skills/design-system-review/SKILL.md
- .opencode/skills/importer-fixture/SKILL.md
- .opencode/skills/importer-idempotency/SKILL.md
- TwoFactorSettings
- confluence-content.ts
- Sprint 9 — Confluence Cloud importer (closed)
- Confluence: what is not imported
- @playwright/test
- server/db.ts

## God Nodes (most connected - your core abstractions)
1. `AppError` - 189 edges
2. `Communities (179 total, 26 thin omitted)` - 154 edges
3. `newId()` - 87 edges
4. `next` - 82 edges
5. `getSessionAuth()` - 75 edges
6. `cn()` - 74 edges
7. `getDb()` - 73 edges
8. `can()` - 66 edges
9. `next-intl` - 66 edges
10. `resolveProjectContext()` - 61 edges

## Surprising Connections (you probably didn't know these)
- `Security review (Sprint 1 scope)` --references--> `can()`  [INFERRED]
  docs/retro/sprint-1.md → packages/core/src/authz.ts
- `Security review (Sprint 2 scope)` --references--> `can()`  [INFERRED]
  docs/retro/sprint-2.md → packages/core/src/authz.ts
- `Security notes` --references--> `can()`  [INFERRED]
  docs/retro/sprint-5.md → packages/core/src/authz.ts
- `v2 epic — Jira Cloud importer` --references--> `adfToDoc()`  [INFERRED]
  IMPLEMENTATION_PLAN.md → packages/editor/src/adf.ts
- `2026-12-04 — Slice D` --references--> `listIssues()`  [INFERRED]
  docs/jira-parity/increment-2-custom-fields-and-issue-types.md → packages/core/src/issues.ts

## Import Cycles
- None detected.

## Communities (188 total, 26 thin omitted)

### Community 0 - "worker/src/notifications.ts"
Cohesion: 0.24
Nodes (9): booleanFromEnv, commaList, Env, envSchema, isProduction(), optionalEmail, optionalString, parseEnv() (+1 more)

### Community 1 - "Communities (194 total, 37 thin omitted)"
Cohesion: 0.01
Nodes (154): Communities (179 total, 26 thin omitted), Community 0 - "worker/src/notifications.ts", Community 102 - "_app.ts", Community 104 - "Sprint 5 — spaces, pages, and the wiki half (closed)", Community 105 - "Known limitations", Community 107 - "scheduler", Community 108 - "volumes", Community 109 - "web" (+146 more)

### Community 2 - "db/src/issue-types.ts"
Cohesion: 0.29
Nodes (5): BASE_ISSUE_TYPES, Transaction, issueType, IssueType, projectIssueTypes

### Community 3 - "mock-db/package.json"
Cohesion: 0.11
Nodes (23): dependencies, @app/core@workspace:*, @app/db@workspace:*, drizzle-orm@0.45.4, @electric-sql/pglite@0.6.1, uuidv7@1.2.1, devDependencies, @types/node@26.6.11 (+15 more)

### Community 4 - "AppError"
Cohesion: 0.06
Nodes (77): requireProjectAccess(), requireProjectView(), createProjectInput, projectsRouter, serializeField(), serializeIssueType(), Suggested Questions, Action (+69 more)

### Community 5 - "newId"
Cohesion: 0.13
Nodes (40): body, pagesRouter, listPageAttachments(), ensurePageWatcher(), isWatchingPage(), notifyPageWatchers(), removePageWatcher(), createPageComment() (+32 more)

### Community 6 - "ref_react"
Cohesion: 0.06
Nodes (42): AdminUser, AdminUsers(), PlaceholderRow(), InviteForm(), AdminUsersPage(), dynamic, Component, Version (+34 more)

### Community 7 - "editor/src/index.ts"
Cohesion: 0.15
Nodes (18): AdfNode, blockMarkdown(), blockTypes, docFromText(), doubleBreakTypes, EditorReference, extractReferences(), visit() (+10 more)

### Community 8 - "service.ts"
Cohesion: 0.15
Nodes (23): buildLoginEmail(), completeLogin(), consumeToken(), emailDomain(), enforceVerifyLimit(), escapeHtml(), invalidLoginError(), isEmailDomainAllowed() (+15 more)

### Community 9 - "auth.ts"
Cohesion: 0.15
Nodes (17): Context, authRouter, codeInput, emailInput, finishLogin(), finishMockLogin(), notificationPreference, notificationPreferencesInput (+9 more)

### Community 10 - "storage.ts"
Cohesion: 0.35
Nodes (18): addMark(), blockNode(), blockNodes(), elementChildren(), findDescendant(), imageBlock(), inlineNodes(), isElement() (+10 more)

### Community 11 - "editor/package.json"
Cohesion: 0.06
Nodes (43): dependencies, node-html-parser@7.0.1, @tiptap/core@3.35.1, @tiptap/extension-highlight@3.35.1, @tiptap/extension-image@3.35.1, @tiptap/extension-placeholder@3.35.1, @tiptap/extension-table@3.35.1, @tiptap/extension-task-item@3.35.1 (+35 more)

### Community 12 - "ui/package.json"
Cohesion: 0.06
Nodes (46): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, cmdk@^1.1.1, lucide-react@1.86.0, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-dropdown-menu@^2.2.1, @radix-ui/react-slot@^1.5.0 (+38 more)

### Community 13 - "with"
Cohesion: 0.05
Nodes (40): concurrency, cancel-in-progress, group, env, NEXT_TELEMETRY_DISABLED, jobs, publish, target (+32 more)

### Community 14 - "custom-field-settings.tsx"
Cohesion: 0.10
Nodes (18): configFromText(), CustomFieldSettings(), archive(), create(), move(), reload(), run(), save() (+10 more)

### Community 15 - "app-shell.tsx"
Cohesion: 0.11
Nodes (23): Filter, ProjectRowData, ProjectsTable(), relativeTime(), AppShell(), NavItem(), primaryNav, useMediaQuery() (+15 more)

### Community 16 - "P1 — credible Jira replacement"
Cohesion: 0.05
Nodes (39): 1. What “Jira standard” means here, 2. Current baseline, 3. Capability matrix, 4.0 Priority summary, 4.10 Query language parity, 4.11 Automation, 4.12 Groups, roles, and issue security, 4.13 Public REST API and webhooks (+31 more)

### Community 17 - "db/package.json"
Cohesion: 0.07
Nodes (37): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+29 more)

### Community 18 - "Increment 2 — Custom fields and issue types (spec)"
Cohesion: 0.08
Nodes (25): 10. Acceptance criteria, 11. Slice order, 12. Risks and open questions, 13. Decision log, 14. Implementation log, 1. Why, 2026-12-04 — Slice B, 2026-12-04 — Slice C (+17 more)

### Community 19 - "core/package.json"
Cohesion: 0.07
Nodes (35): dependencies, @app/db@workspace:*, @app/editor@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, fast-check@^4.11.0, testcontainers@12.2.2 (+27 more)

### Community 20 - "worker/package.json"
Cohesion: 0.08
Nodes (34): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/importers@workspace:*, @app/storage@workspace:*, drizzle-orm@0.45.4, nodemailer@10.6.3 (+26 more)

### Community 21 - "utils.ts"
Cohesion: 0.19
Nodes (17): beginLogin(), decodeBase32(), escapeRegExp(), hasMailFor(), LoginMail, MailpitAddress, MailpitDetail, MailpitList (+9 more)

### Community 22 - "ConfluenceClient"
Cohesion: 0.11
Nodes (13): AtlassianClient, AtlassianClientOptions, AtlassianError, ConfluencePage, FetchLike, mapWithConcurrency(), parseRetryAfter(), retryable() (+5 more)

### Community 23 - "page-editor.tsx"
Cohesion: 0.08
Nodes (16): AncestorRow, AttachmentRow, authorName(), BacklinkRow, collectHeadings(), visit(), CommentRow, Heading (+8 more)

### Community 24 - "(app)/page.tsx"
Cohesion: 0.14
Nodes (14): dynamic, WorkspaceLayout(), dynamic, LayoutProps, ProjectLayout(), ProjectShell(), Demo script (working software), Follow-ups (+6 more)

### Community 25 - "importers/package.json"
Cohesion: 0.09
Nodes (30): dependencies, @app/core@workspace:*, @app/db@workspace:*, @app/editor@workspace:*, @app/storage@workspace:*, zod@4.6.7, devDependencies, testcontainers@12.2.2 (+22 more)

### Community 26 - "seed.ts"
Cohesion: 0.21
Nodes (14): createDatabase(), DatabaseOptions, Sql, seedProjectIssueTypes(), loadRootEnv(), issues, projects, spaces (+6 more)

### Community 27 - "getDb"
Cohesion: 0.10
Nodes (48): BrowseIssuePage(), dynamic, firstValue(), PageProps, safeReturnTo(), dynamic, PageProps, ProjectBacklogPage() (+40 more)

### Community 28 - "useIssueDetail"
Cohesion: 0.13
Nodes (4): isConflict(), useIssueDetail(), addLabel(), save()

### Community 29 - "Agent guide"
Cohesion: 0.20
Nodes (10): Agent guide, Always, Codebase graph (graphify), Commands, Conventions, graphify, Layout and dependency rules, Never (+2 more)

### Community 30 - "biome.json"
Cohesion: 0.08
Nodes (25): css, parser, files, includes, formatter, enabled, indentStyle, indentWidth (+17 more)

### Community 31 - "Page details"
Cohesion: 0.07
Nodes (28): `/admin/imports`, `/admin/imports/confluence`, `/admin/users`, APIs that support pages, Demo sequence, `/dev/ui`, `/` Home, `/landing` (+20 more)

### Community 32 - "core/src/index.ts"
Cohesion: 0.06
Nodes (54): category, rules, workflowsRouter, getAttachmentByExternalId(), softDeleteAttachment(), verifyTotpLogin(), IssueEventInput, listInvitations() (+46 more)

### Community 33 - "worker/src/index.ts"
Cohesion: 0.13
Nodes (26): sendFilterDigests(), COMMANDS, ConfluenceCliConfig, createAdmin(), databaseUrl(), importConfluence(), main(), migrate() (+18 more)

### Community 34 - "Increment 3 — Functional depth (complete)"
Cohesion: 0.20
Nodes (9): 1. Worklogs (time tracking), 2. Board configuration, 3. Sprint reports, 4. Saved-filter subscriptions, 5. CSV import/export, Follow-ups, Increment 3 — Functional depth (complete), Verification (+1 more)

### Community 35 - "sprint1.integration.test.ts"
Cohesion: 0.12
Nodes (30): commentsRouter, notificationsRouter, AuthSettings, createComment(), deleteComment(), getWatchState(), listComments(), ReadExecutor (+22 more)

### Community 36 - "timeline-page.tsx"
Cohesion: 0.05
Nodes (48): addDays(), arrowGeometry(), BarControls, diffDays(), DragMode, DragState, GanttRowLabel(), nextMonth() (+40 more)

### Community 37 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 38 - "Implementation plan — remaining phases"
Cohesion: 0.12
Nodes (16): Completed phases (reference), Contract documents, Decision log, Implementation plan — remaining phases, Jira parity program, Later themes, Phase 6 — Hardening and release (remaining), Phase overview (+8 more)

### Community 39 - "scripts"
Cohesion: 0.07
Nodes (28): scripts, app:url, boundaries, build, db:generate, db:migrate, db:reset, db:seed (+20 more)

### Community 40 - "command-palette.tsx"
Cohesion: 0.12
Nodes (33): AttachmentItem(), AttachmentThumb(), AttachmentView, formatBytes(), iconFor(), isImage(), isPreviewable(), CommandPalette() (+25 more)

### Community 41 - "web/package.json"
Cohesion: 0.12
Nodes (17): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/nprogress@^0.2.3, @types/react@19.3.3, @types/react-dom@19.3.0 (+9 more)

### Community 42 - "src/imports.ts"
Cohesion: 0.16
Nodes (16): importsRouter, requireAdmin(), cancelImportRun(), getImportRun(), ImportOutcome, ImportProgressEvent, ImportSource, ImportStatus (+8 more)

### Community 43 - "notification-preferences.ts"
Cohesion: 0.09
Nodes (24): tick(), markEmailed(), PendingNotification, sendCoalescedNotifications(), sendCoalescedNotificationsOnce(), DEFAULT_PREFERENCES, defaultNotificationPreferences(), EmailMode (+16 more)

### Community 44 - "package.json"
Cohesion: 0.10
Nodes (24): description, devDependencies, @axe-core/playwright@4.14.1, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, @playwright/test@1.65.2, postgres@4.2.0, turbo@2.11.13 (+16 more)

### Community 45 - "issue-list-page.tsx"
Cohesion: 0.09
Nodes (20): Cursor, formatDate(), formatDay(), GroupKey, isOverdue(), IssueListPage(), applyQuick(), inlineStatus() (+12 more)

### Community 46 - "sql.ts"
Cohesion: 0.06
Nodes (58): Decisions, Evidence, Follow-ups, Shipped, Sprint 6 — search, palette, preferences, and screenshot tooling (closed), dateFields, equalityFields, fieldSet (+50 more)

### Community 47 - "adf.ts"
Cohesion: 0.22
Nodes (18): Imports, AdfMark, adfPlainText(), adfToDoc(), convertBlock(), convertBlocks(), convertInline(), convertMarks() (+10 more)

### Community 48 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 49 - "Jira flow comparison and UI fix list — 2026-12-04"
Cohesion: 0.15
Nodes (13): 1. Method, 2. Executive verdict, 3. Page-by-page comparison, 4. Where the current flow is actively wrong, 5. Fix list, 6. Recommended order, 7. What not to copy from Jira, 8. Success test (+5 more)

### Community 50 - "storage/package.json"
Cohesion: 0.13
Nodes (18): dependencies, uuidv7@1.2.1, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 51 - "web/package.json"
Cohesion: 0.06
Nodes (46): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/editor@workspace:*, @app/mock-db@workspace:*, @app/ui@workspace:*, @dnd-kit/sortable@10.0.0 (+38 more)

### Community 52 - "design-audit.mjs"
Cohesion: 0.16
Nodes (17): checkContrast(), checkRawColors(), contrastRatio(), main(), NON_TEXT_PAIRS, parseColor(), parseTokenBlocks(), RAW_COLOR_ALLOWLIST (+9 more)

### Community 53 - "issue-full-page.tsx"
Cohesion: 0.10
Nodes (30): Crumb(), DeletedIssue, DeletedIssueView(), IssueDocument(), IssueFullPage(), BacklogCursor, Destination, IssueDetailPanel() (+22 more)

### Community 54 - "newId"
Cohesion: 0.07
Nodes (43): createAttachment(), CreateAttachmentInput, appSecret, targetTypes, AppErrorOptions, isAppError(), statusByCode, ProjectEvent (+35 more)

### Community 55 - "Plan: fix the UI and make the flow Jira-like"
Cohesion: 0.15
Nodes (13): 1. Principle, 2. Target flow (what "Jira-like" means here), 3. Phases, 4. Order and dependencies, 5. Verification, 6. Model and effort, 7. Risks and decisions needed, Phase 1: entry points and context (P0) (+5 more)

### Community 56 - "Jira parity acceptance criteria — Increment 1"
Cohesion: 0.05
Nodes (38): Conventions, Jira parity acceptance criteria — Increment 1, JP-AC-02 — Issue continuity and project context, JP-AC-03 — Issue detail fields, JP-AC-04 — List row surfaces, JP-AC-05 — Board and backlog surfaces, JP-AC-06 — Summary counts, JP-AC-07 — Navigation cleanup (+30 more)

### Community 57 - "getDb"
Cohesion: 0.11
Nodes (21): dynamic, PageProps, dynamic, ProjectsPage(), LocaleSelector(), NotificationPreferences(), dynamic, ProfileSettingsPage() (+13 more)

### Community 58 - "authz.ts"
Cohesion: 0.09
Nodes (26): adminRouter, escapeHtml(), inviteEmail(), requireAdmin(), nameFromEmail(), adminActions, editorActions, effectiveRole() (+18 more)

### Community 59 - "theme-provider.tsx"
Cohesion: 0.24
Nodes (7): applyTheme(), ResolvedTheme, systemTheme(), ThemeContext, ThemeContextValue, ThemePreference, ThemeProvider()

### Community 60 - "src/spaces.ts"
Cohesion: 0.18
Nodes (23): spacesRouter, access(), addMember(), createUser(), setup(), setupPage(), setupSpace(), addSpaceMember() (+15 more)

### Community 61 - "UI audit: Jira-style flow and current problems"
Cohesion: 0.22
Nodes (9): 1. Goal, 2. What is there now, 3. Problems, by priority, 4. Suggested order of work, 5. Model recommendation, P0: flow breaks from Jira, P1: layout and component quality, P2: navigation and polish (+1 more)

### Community 63 - "Release guide"
Cohesion: 0.12
Nodes (15): 10. Single-host Docker release, 11. Rollback, 12. Record the release, 1. Verify the branch, 2. Run the full gate, 3. Review the release scope, 4. Cut the release, 5. Watch the release workflow (+7 more)

### Community 64 - "with"
Cohesion: 0.12
Nodes (16): with, cache, cache-from, cache-to, context, fetch-depth, file, load (+8 more)

### Community 65 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution (+8 more)

### Community 66 - "Jira parity workflow"
Cohesion: 0.22
Nodes (8): Default slice order, Definition of done, Hard rules, Jira parity workflow, Read first, Report, Use the graph first, Workflow

### Community 67 - "theme-provider.tsx"
Cohesion: 0.17
Nodes (8): nprogress@^0.2.0, metadata, RootLayout(), viewport, RouteProgress(), RouteProgressInner(), ServiceWorkerRegister(), nprogress

### Community 68 - "docs/package.json"
Cohesion: 0.12
Nodes (12): devDependencies, vitepress@1.6.4, name, private, scripts, build, dev, preview (+4 more)

### Community 69 - "tasks"
Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, globalPassThroughEnv, $schema, tasks, build (+6 more)

### Community 70 - "Jira parity workflow"
Cohesion: 0.22
Nodes (8): Default slice order, Definition of done, Hard rules, Jira parity workflow, Read first, Report, Use the graph first, Workflow

### Community 71 - "ui/src/index.ts"
Cohesion: 0.11
Nodes (48): baseTypeLabelKey(), baseTypes, IssueTypeSettings(), archive(), create(), reload(), run(), saveName() (+40 more)

### Community 72 - "ci.yml"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, name, on, pull_request, push, permissions (+3 more)

### Community 73 - "BacklogPage"
Cohesion: 0.21
Nodes (9): BacklogPage(), moveIssue(), reload(), reorderIssue(), run(), TypeIcon(), NewIssueDialog(), create() (+1 more)

### Community 74 - "ui/page.tsx"
Cohesion: 0.33
Nodes (5): accentTokens, DesignSystemPage(), neutralTokens, semanticTokens, typeRows

### Community 75 - "README.md"
Cohesion: 0.25
Nodes (8): Commands, Delivery plan, Layout, Prerequisites, Quick start, Releases and Docker, Status, Vectorize

### Community 76 - "Architecture"
Cohesion: 0.15
Nodes (13): Architecture, Authentication and sessions, Authorization, Background jobs, Deployment, Domain model, Files, Quality gates (+5 more)

### Community 77 - "Confluence migration guide"
Cohesion: 0.15
Nodes (12): Commit, Confluence migration guide, Dry run, Mapping config, Not imported, Performance, Placeholder users, Prerequisites (+4 more)

### Community 78 - "space-home.tsx"
Cohesion: 0.20
Nodes (17): DeletedRow, PageRow, SpaceHome(), childrenOf(), createPage(), dropOn(), indent(), move() (+9 more)

### Community 79 - "next"
Cohesion: 0.11
Nodes (12): dynamic, GET(), dynamic, GET(), dynamic, POST(), dynamic, PageProps (+4 more)

### Community 80 - "Codebase audit — 2026-12-03"
Cohesion: 0.17
Nodes (11): Codebase audit — 2026-12-03, Correctness and data integrity, Critical findings fixed, Database and queries, Importer, Progress, Remaining limitations, Scope (+3 more)

### Community 81 - "workflow/page.tsx"
Cohesion: 0.40
Nodes (5): dynamic, PageProps, WorkflowEditor(), reload(), run()

### Community 82 - "UI guide — how the interface behaves"
Cohesion: 0.18
Nodes (11): 1. Tokens are the only source of truth, 2. Layout system, 3. Component states, 4. Keyboard model, 5. English and Japanese are equal layout cases, 6. Status, type, and people — the shared visual language, 7. Do / Don't, App-level classes (+3 more)

### Community 83 - "sprint1.spec.ts"
Cohesion: 0.22
Nodes (12): beginLogin(), escapeRegExp(), LoginMail, MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, parseLoginMail() (+4 more)

### Community 84 - "env"
Cohesion: 0.17
Nodes (12): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+4 more)

### Community 85 - "db/src/schema.ts"
Cohesion: 0.04
Nodes (54): bytea, citext, comments, components, entityLinks, fieldType, FieldType, FilterSubscription (+46 more)

### Community 86 - "issue-inline-fields.tsx"
Cohesion: 0.15
Nodes (26): AssigneeMenu(), IssueStatusBadge(), PRIORITIES, priorityLabelKey(), PriorityMenu(), SprintMenu(), StatusMenu(), statusVariant() (+18 more)

### Community 87 - "M2 hardening slice"
Cohesion: 0.25
Nodes (7): Closed in this slice, Fourth hardening slice — drag, live updates, large seed, M2 hardening slice, Second hardening slice — table view, Still open from S2/S3, Third hardening slice — table polish and trash purge, Verification

### Community 88 - "sprint5.spec.ts"
Cohesion: 0.16
Nodes (11): onePixelPng, clearRateLimits(), createTestUser(), inviteTestUser(), upsertTestUser(), MailpitAddress, MailpitDetail, MailpitList (+3 more)

### Community 89 - "landing/page.tsx"
Cohesion: 0.18
Nodes (12): issues, LandingProductDemo(), onTabKeyDown(), selectTab(), TabId, tabs, compareRows, dynamic (+4 more)

### Community 90 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, incremental, jsx, noEmit, paths, plugins, exclude (+2 more)

### Community 91 - "Contributing to Vectorize"
Cohesion: 0.18
Nodes (11): Before you start, Branches and commits, Checks, Contributing to Vectorize, Documentation, Migrations, Pull request checklist, Questions (+3 more)

### Community 92 - "Docker deployment"
Cohesion: 0.18
Nodes (11): 1. Create `.env`, 2. Start, 3. Migrations, 4. Scheduler, 5. Backups, Docker deployment, Image limitations, Multi-replica limitations (+3 more)

### Community 93 - "Vercel deployment"
Cohesion: 0.18
Nodes (9): Deploy recipe, Environment currently set, Known Vercel limitations, Needs verification/action from the owner, Vercel deployment, What is deployed, Follow-ups (moved out of the sprint), Security notes (+1 more)

### Community 94 - "EmptyState"
Cohesion: 0.06
Nodes (40): badgeClass(), csvCell(), ImportRun, ImportRuns(), downloadReport(), RunStats, AdminImportsPage(), dynamic (+32 more)

### Community 95 - "reset-db.mjs"
Cohesion: 0.29
Nodes (4): args, force, seed, sql

### Community 96 - "totp.ts"
Cohesion: 0.20
Nodes (17): beginTotpSetup(), decodeBase32(), disableTotp(), enableTotp(), encodeBase32(), generateTotpSecret(), isTotpEnabled(), matchedTotpStep() (+9 more)

### Community 97 - "export/route.ts"
Cohesion: 0.13
Nodes (18): dynamic, GET(), parseRange(), RouteProps, dynamic, GET(), RouteProps, safeName() (+10 more)

### Community 98 - "requestLogin"
Cohesion: 0.27
Nodes (13): requestLogin(), constantTimeEqual(), generateLoginCode(), generateLoginToken(), hashLoginCode(), hashToken(), LOGIN_CODE_DIGITS, LOGIN_TOKEN_BYTES (+5 more)

### Community 99 - "caddy"
Cohesion: 0.20
Nodes (10): depends_on, environment, image, ports, restart, volumes, web, DOMAIN (+2 more)

### Community 102 - "_app.ts"
Cohesion: 0.10
Nodes (35): AppRouter, attachmentsRouter, filtersRouter, searchRouter, isoDate, sprintsRouter, appErrorMiddleware, causeOf() (+27 more)

### Community 104 - "Sprint 5 — spaces, pages, and the wiki half (closed)"
Cohesion: 0.33
Nodes (5): Design review notes, Follow-ups (still out of scope), Security notes, Shipped, Sprint 5 — spaces, pages, and the wiki half (closed)

### Community 105 - "Known limitations"
Cohesion: 0.29
Nodes (7): Confluence importer, Docker deployment, Known limitations, Operations / security follow-ups, Product / v1 scope, Storage / files, Vercel deployment

### Community 107 - "scheduler"
Cohesion: 0.22
Nodes (8): name, command, env_file, image, restart, volumes, services, scheduler

### Community 108 - "volumes"
Cohesion: 0.22
Nodes (9): name, name, name, name, volumes, caddy_config, caddy_data, files (+1 more)

### Community 109 - "web"
Cohesion: 0.22
Nodes (9): migrate, condition, depends_on, web, depends_on, env_file, image, restart (+1 more)

### Community 110 - "mock-db/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 111 - "jobs"
Cohesion: 0.13
Nodes (19): steps, steps, GITHUB_TOKEN, jobs, mock-e2e, secret-scan, verify, runs-on (+11 more)

### Community 112 - "Confluence 移行ガイド（日本語）"
Cohesion: 0.18
Nodes (10): Confluence 移行ガイド（日本語）, インポート後の確認, コミット, ドライラン, プレースホルダーユーザー, マッピング設定, 中断と再開, 再実行 (+2 more)

### Community 113 - "Features"
Cohesion: 0.17
Nodes (12): Accounts and access, Explicitly not in v1, Features, Files and editor, Issue views, Notifications and email, Product, Projects and issues (+4 more)

### Community 114 - "responsive-screenshots.ts"
Cohesion: 0.29
Nodes (11): capture(), captureAll(), isUp(), main(), OUTPUT, projectKey(), ROOT, signIn() (+3 more)

### Community 115 - "migrate"
Cohesion: 0.25
Nodes (8): postgres, command, depends_on, env_file, image, restart, condition, migrate

### Community 116 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 117 - "UI polish"
Cohesion: 0.25
Nodes (7): Before touching a screen, Hard rules, Polish levers, in order, Report, Review loop, Tools, UI polish

### Community 118 - "env"
Cohesion: 0.50
Nodes (5): env, MOCK_MODE, NEXT_TELEMETRY_DISABLED, TURBO_TELEMETRY_DISABLED, env

### Community 119 - "src/projects.ts"
Cohesion: 0.20
Nodes (14): CreateProjectForm(), onNameChange(), NewProjectDialog(), WorkflowId, Access, NewSpaceDialog(), defaultRoleForAccess(), normalizeProjectKey() (+6 more)

### Community 120 - "getSessionAuth"
Cohesion: 0.10
Nodes (28): greetingKey(), HomePage(), IssueItem, loadWork(), ResolvedSession, toHomeIssue(), userHour(), dynamic (+20 more)

### Community 121 - "Sprint 3 — board, backlog, sprints, ranks"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 3 scope), Sprint 3 — board, backlog, sprints, ranks, Test evidence, What shipped

### Community 122 - "docker"
Cohesion: 0.25
Nodes (8): needs, runs-on, strategy, timeout-minutes, docker, target, fail-fast, matrix

### Community 123 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 124 - "Findings"
Cohesion: 0.15
Nodes (12): 1. Missing core primitives (blocker), 2. Dialog contract violations, 3. Dropdown submenu inconsistency, 4. Theme bridge incomplete, 5. Avatar sizes, 6. Motion and reduced-motion gaps, 7. Loading state, 8. Raw class usage (largest systemic issue) (+4 more)

### Community 125 - "UI polish"
Cohesion: 0.25
Nodes (7): Before touching a screen, Hard rules, Polish levers, in order, Report, Review loop, Tools, UI polish

### Community 127 - "ref_node_fs"
Cohesion: 0.20
Nodes (8): listStoredKeys(), walk(), purgeOrphanFiles(), attachments, contentDisposition(), sha256(), count, pages

### Community 128 - "board-page.tsx"
Cohesion: 0.10
Nodes (20): BoardCard(), BoardColumn(), renderCard(), BoardCursor, BoardPage(), assignToMe(), move(), onDragEnd() (+12 more)

### Community 129 - "e2e"
Cohesion: 0.29
Nodes (7): runs-on, services, timeout-minutes, e2e, image, ports, mailpit

### Community 130 - "tsconfig.base.json"
Cohesion: 0.29
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 131 - "ui/tsconfig.json"
Cohesion: 0.29
Nodes (6): compilerOptions, jsx, noEmit, types, extends, include

### Community 132 - "worker/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 133 - "environment"
Cohesion: 0.67
Nodes (4): STORAGE_DRIVER, STORAGE_LOCAL_PATH, environment, environment

### Community 134 - "ref_node_url"
Cohesion: 0.15
Nodes (8): nextConfig, rootPackage, withNextIntl, args, envPath, match, normalized, ROOT

### Community 136 - "Environment variables"
Cohesion: 0.22
Nodes (8): Authentication and email, Core, Environment variables, Examples, Importer CLI, Instance and logging, Notes, Storage

### Community 137 - "core/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 138 - "db/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 139 - "editor/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 140 - "importers/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 141 - "storage/tsconfig.json"
Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 142 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

### Community 143 - "healthcheck"
Cohesion: 0.40
Nodes (5): interval, retries, test, timeout, healthcheck

### Community 144 - "Contributing"
Cohesion: 0.40
Nodes (4): Before reporting completion, Contributing, Quick start, Rules

### Community 145 - "UI flow implementation progress — 2026-12-04"
Cohesion: 0.18
Nodes (11): Jira parity Increment 2 Slice D — 2026-12-04, Jira parity Increment 3 — 2026-12-04, Jira parity Slice 4 — 2026-12-04, Notes / decisions, P0 — core flow, P1 — daily speed, P2 — consistency and polish, Status legend (+3 more)

### Community 146 - "Mock server"
Cohesion: 0.18
Nodes (10): Direct Next.js startup, Limitations, Mock e2e, Mock server, Sign in, Start it, Stop or reset, Troubleshooting (+2 more)

### Community 147 - "screenshots.ts"
Cohesion: 0.33
Nodes (10): applyTheme(), capture(), isUp(), MailpitMessage, main(), OUTPUT, ROOT, signIn() (+2 more)

### Community 148 - "confluence-import.ts"
Cohesion: 0.09
Nodes (37): deleteImportSecret(), publishImportEvent(), saveImportSecret(), updateImportRun(), getPageByExternalId(), recordPageVersion(), getSpaceByExternalId(), attachmentSchema (+29 more)

### Community 150 - "screenshots.ts"
Cohesion: 0.17
Nodes (11): blocked, data, raw, child, env, fail(), git(), main() (+3 more)

### Community 151 - "fields/page.tsx"
Cohesion: 0.36
Nodes (7): FieldSettings(), addComponent(), addVersion(), run(), dynamic, FieldSettingsPage(), PageProps

### Community 152 - "locale-selector.tsx"
Cohesion: 0.36
Nodes (4): isLocale(), Locale, LOCALE_COOKIE_NAME, locales

### Community 153 - "src/issues.ts"
Cohesion: 0.05
Nodes (81): createInput, estimateValue, fieldValuesInput, isoDate, issuePriority, issuesRouter, issueType, nullableId (+73 more)

### Community 158 - "Graph Report - Vectorize  (2026-12-04)"
Cohesion: 0.22
Nodes (8): Community Hubs (Navigation), Corpus Check, Graph Freshness, Graph Report - Vectorize  (2026-12-04), Import Cycles, Knowledge Gaps, Summary, Surprising Connections (you probably didn't know these)

### Community 159 - "project-members.tsx"
Cohesion: 0.83
Nodes (4): ProjectMembers(), add(), remove(), run()

### Community 160 - "verify/page.tsx"
Cohesion: 0.32
Nodes (6): dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm(), peekLoginToken()

### Community 161 - "mock-db/src/index.ts"
Cohesion: 0.48
Nodes (6): createMockDatabase(), migrate(), migrationsFolder, pageBody(), postgresJsCompatible(), seed()

### Community 162 - "confluence/page.tsx"
Cohesion: 0.39
Nodes (6): MappingBuilder(), copy(), download(), validate(), ConfluenceMappingPage(), dynamic

### Community 163 - "IssueWorklogs"
Cohesion: 0.39
Nodes (8): formatDuration(), IssueWorklogs(), add(), beginEdit(), run(), save(), secondsFrom(), splitDuration()

### Community 164 - "trash/page.tsx"
Cohesion: 0.33
Nodes (3): dynamic, PageProps, TrashPage()

### Community 165 - "Sprint 7 — timeline and importer foundation (closed)"
Cohesion: 0.33
Nodes (5): Deliberately deferred to Sprint 9, Evidence, Security notes, Shipped, Sprint 7 — timeline and importer foundation (closed)

### Community 166 - "settings-nav.tsx"
Cohesion: 0.47
Nodes (4): dynamic, LayoutProps, ProjectSettingsLayout(), SettingsNav()

### Community 168 - "Sprint 2 — demo, retro, and security review"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 2 scope), Sprint 2 — demo, retro, and security review, Test evidence, What shipped

### Community 169 - "mailer.ts"
Cohesion: 0.50
Nodes (3): deliverEmail(), getTransporter(), OutgoingEmail

### Community 180 - "TwoFactorSettings"
Cohesion: 0.52
Nodes (7): TwoFactorSettings(), disable(), disableCode(), enable(), enableCode(), reset(), startSetup()

### Community 184 - "confluence-content.ts"
Cohesion: 0.17
Nodes (12): Editor extension review, Imports and administration, Shipped, Editor extension review, toPlainText(), storageToDoc(), validateDoc(), confluenceBodyToDoc() (+4 more)

### Community 186 - "Sprint 9 — Confluence Cloud importer (closed)"
Cohesion: 0.29
Nodes (6): Demo, Follow-ups, Retros, Security review, Shipped, Sprint 9 — Confluence Cloud importer (closed)

### Community 191 - "Confluence: what is not imported"
Cohesion: 0.40
Nodes (4): Confluence: what is not imported, Not imported, Related, What happens to unsupported content

### Community 201 - "server/db.ts"
Cohesion: 0.10
Nodes (25): dynamic, GET(), mockEventStream(), WorkspaceEvent, dynamic, POST(), handler(), register() (+17 more)

## Knowledge Gaps
- **2 isolated node(s):** `RFC-6238`, `RFC-6238`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1465 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Communities (179 total, 26 thin omitted)` connect `Communities (194 total, 37 thin omitted)` to `Graph Report - Vectorize  (2026-12-04)`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `AppError` (e.g. with `Conventions` and `Rules of the codebase`) actually correct?**
  _`AppError` has 7 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-6238`, `RFC-6238` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Communities (194 total, 37 thin omitted)` be split into smaller, more focused modules?**
  _Cohesion score 0.012987012987012988 - nodes in this community are weakly interconnected._
- **Why does `Graph Report - Vectorize  (2026-12-04)` connect `Graph Report - Vectorize  (2026-12-04)` to `Communities (194 total, 37 thin omitted)`, `getDb`, `AppError`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `newId()` (e.g. with `God Nodes (most connected - your core abstractions)` and `Suggested Questions`) actually correct?**
  _`newId()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `mock-db/package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.10869565217391304 - nodes in this community are weakly interconnected._