# Graph Report - Vectorize  (2026-12-05)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 4317 nodes · 11648 edges · 204 communities (177 shown, 27 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 181 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e2bafff1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- config/src/index.ts
- Communities (194 total, 37 thin omitted)
- getIssueDetail
- mock-db/package.json
- AppError
- src/pages.ts
- confluence/page.tsx
- src/comments.ts
- packages_db_src_index_database
- importers/src/index.ts
- src/projects.ts
- editor/package.json
- ui/package.json
- with
- Button
- core/src/index.ts
- P1 — credible Jira replacement
- db/package.json
- Increment 2 — Custom fields and issue types (spec)
- core/package.json
- worker/package.json
- board-page.tsx
- ConfluenceClient
- page-editor.tsx
- issue-list-page.tsx
- importers/package.json
- sprint1.integration.test.ts
- resolveProjectContext
- gantt.ts
- Agent guide
- biome.json
- Page details
- transaction.ts
- worker/src/index.ts
- Increment 3 — Functional depth (complete)
- confluence.ts
- TimelinePage
- postgres
- profile/page.tsx
- scripts
- editor/src/index.ts
- web/package.json
- _app.ts
- src/spaces.ts
- package.json
- jira-import.ts
- parser.ts
- adf.ts
- config/package.json
- Jira flow comparison and UI fix list — 2026-12-04
- storage/package.json
- worker/src/webhooks.ts
- design-audit.mjs
- issue-full-page.tsx
- release.mjs
- Plan: fix the UI and make the flow Jira-like
- 9. Implementation log
- request.ts
- src/imports.ts
- (app)/page.tsx
- Mock server
- UI audit: Jira-style flow and current problems
- Increment 14 — Jira Cloud importer (CLI-first complete)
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
- src/automation.ts
- sprint5.spec.ts
- README.md
- Architecture
- Confluence migration guide
- SpaceHome
- getDb
- Codebase audit — 2026-12-03
- errors.ts
- UI guide — how the interface behaves
- sprint1.spec.ts
- env
- db/src/schema.ts
- Explicitly deferred work
- storage.ts
- utils.ts
- landing/page.tsx
- compilerOptions
- Contributing to Vectorize
- Docker deployment
- Vercel deployment
- routers/issues.ts
- new-project-dialog.tsx
- EmptyState
- db/src/index.ts
- devDependencies
- caddy
- web/package.json
- Increment 6 — Automation depth (complete)
- security.ts
- Increment 7 — Issue security and permission schemes (complete)
- Sprint 5 — spaces, pages, and the wiki half (closed)
- Known limitations
- Increment 12 — Agile and reporting depth (complete)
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
- FixtureConfluenceSource
- [key]/export/route.ts
- Sprint 3 — board, backlog, sprints, ranks
- docker
- postgres
- Findings
- UI polish
- @tiptap/react
- mock-db/src/index.ts
- createSpace
- e2e
- tsconfig.base.json
- ui/tsconfig.json
- worker/tsconfig.json
- LocalStorage
- FixtureJiraSource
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
- next.config.ts
- screenshots.ts
- confluence-import.ts
- OtpInput
- Jira parity program
- Increment 10 — API hardening and attachments (complete)
- src/issues.ts
- backup.sh
- docs/index.md
- pnpm-workspace.yaml
- web/AGENTS.md
- Graph Report - Vectorize  (2026-12-04)
- scripts
- Increment 15 — Jira import completion (complete)
- M2 hardening slice
- theme-provider.tsx
- Increment 5 — Creation automation (complete)
- layoutGantt
- Jira parity acceptance criteria — Increment 1
- Increment 4 — Collaboration and platform (complete)
- Sprint 2 — demo, retro, and security review
- Increment 8 — Write API and OpenAPI (complete)
- timeline-page.tsx
- rank.ts
- CLAUDE.md
- .claude/skills/design-system-review/SKILL.md
- .claude/skills/importer-fixture/SKILL.md
- .claude/skills/importer-idempotency/SKILL.md
- .opencode/skills/design-system-review/SKILL.md
- .opencode/skills/importer-fixture/SKILL.md
- .opencode/skills/importer-idempotency/SKILL.md
- next-intl
- Increments 16–23 — Enterprise, platform, and polish (shipped surface)
- newId
- Sprint 9 — Confluence Cloud importer (closed)
- roles/page.tsx
- Increment 13 — Query and filter depth (complete)
- Confluence: what is not imported
- Increment 9 — Webhooks (complete)
- isAppError
- Increment 11 — Dashboard gadgets (complete)
- Pages and features to display
- @playwright/test
- settings/layout.tsx
- server/db.ts
- @dnd-kit/core
- SecurityLevelSettings
- next
- environment
- lucide-react@1.86.0
- postgres@4.2.0
- @trpc/server

## God Nodes (most connected - your core abstractions)
1. `AppError` - 262 edges
2. `Communities (188 total, 26 thin omitted)` - 163 edges
3. `getDb()` - 126 edges
4. `newId()` - 118 edges
5. `resolveProjectContext()` - 109 edges
6. `getSessionAuth()` - 100 edges
7. `next` - 100 edges
8. `can()` - 90 edges
9. `next-intl` - 88 edges
10. `assertCan()` - 74 edges

## Surprising Connections (you probably didn't know these)
- `Conventions` --references--> `AppError`  [INFERRED]
  AGENTS.md → packages/core/src/errors.ts
- `Rules of the codebase` --references--> `AppError`  [INFERRED]
  CONTRIBUTING.md → packages/core/src/errors.ts
- `Triggers` --references--> `createIssue()`  [INFERRED]
  docs/jira-parity/increment-6-automation-depth.md → packages/core/src/issues.ts
- `Issue security levels` --references--> `updateIssue()`  [INFERRED]
  docs/jira-parity/increment-7-issue-security-and-permissions.md → packages/core/src/issues.ts
- `JP-AC-01 — Create issue from anywhere` --references--> `NewIssueDialog()`  [INFERRED]
  docs/jira-parity/acceptance-criteria.md → apps/web/src/components/new-issue-dialog.tsx

## Import Cycles
- 4-file cycle: `packages/core/src/events.ts -> packages/core/src/webhooks.ts -> packages/core/src/projects.ts -> packages/core/src/workflows.ts -> packages/core/src/events.ts`

## Communities (204 total, 27 thin omitted)

### Community 0 - "config/src/index.ts"
Cohesion: 0.16
Nodes (14): listStoredKeys(), walk(), purgeOrphanFiles(), Limitations, booleanFromEnv, commaList, Env, envSchema (+6 more)

### Community 1 - "Communities (194 total, 37 thin omitted)"
Cohesion: 0.01
Nodes (163): Communities (188 total, 26 thin omitted), Community 0 - "worker/src/notifications.ts", Community 102 - "_app.ts", Community 104 - "Sprint 5 — spaces, pages, and the wiki half (closed)", Community 105 - "Known limitations", Community 107 - "scheduler", Community 108 - "volumes", Community 109 - "web" (+155 more)

### Community 2 - "getIssueDetail"
Cohesion: 0.09
Nodes (58): DELETE(), dynamic, GET(), bulkSchema, dynamic, POST(), priority, dynamic (+50 more)

### Community 3 - "mock-db/package.json"
Cohesion: 0.11
Nodes (23): dependencies, @app/core@workspace:*, @app/db@workspace:*, drizzle-orm@0.45.4, @electric-sql/pglite@0.6.1, uuidv7@1.2.1, devDependencies, @types/node@26.6.11 (+15 more)

### Community 4 - "AppError"
Cohesion: 0.06
Nodes (77): requireProjectAccess(), requireProjectView(), requireObject(), createProjectInput, projectsRouter, serializeField(), serializeIssueType(), Error and transaction conventions (+69 more)

### Community 5 - "src/pages.ts"
Cohesion: 0.15
Nodes (40): body, pagesRouter, listPageAttachments(), syncEntityLinks(), ensurePageWatcher(), isWatchingPage(), notifyPageWatchers(), removePageWatcher() (+32 more)

### Community 6 - "confluence/page.tsx"
Cohesion: 0.39
Nodes (6): MappingBuilder(), copy(), download(), validate(), ConfluenceMappingPage(), dynamic

### Community 7 - "src/comments.ts"
Cohesion: 0.26
Nodes (16): commentsRouter, createComment(), deleteComment(), getWatchState(), listComments(), ReadExecutor, requireCommentAccess(), unwatchIssue() (+8 more)

### Community 8 - "packages_db_src_index_database"
Cohesion: 0.07
Nodes (36): dateInput, serializeWorklog(), worklogsRouter, cancelImportRun(), appSecret, createUser(), readImportSecret(), createRealUser() (+28 more)

### Community 9 - "importers/src/index.ts"
Cohesion: 0.09
Nodes (32): AtlassianClientOptions, attachmentSchema, boardSchema, categorySchema, commentPageSchema, commentSchema, JiraDiscovery, fieldSchema (+24 more)

### Community 10 - "src/projects.ts"
Cohesion: 0.08
Nodes (28): workflowsRouter, BoardSwimlane, CreatedProject, CreateProjectInput, projectInitialStatusName(), ProjectSummary, ReadExecutor, AllowedTransition (+20 more)

### Community 11 - "editor/package.json"
Cohesion: 0.09
Nodes (31): dependencies, node-html-parser@7.0.1, @tiptap/core@3.35.1, @tiptap/extension-highlight@3.35.1, @tiptap/extension-image@3.35.1, @tiptap/extension-placeholder@3.35.1, @tiptap/extension-table@3.35.1, @tiptap/extension-task-item@3.35.1 (+23 more)

### Community 12 - "ui/package.json"
Cohesion: 0.06
Nodes (46): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, cmdk@^1.1.1, lucide-react@1.86.0, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-dropdown-menu@^2.2.1, @radix-ui/react-slot@^1.5.0 (+38 more)

### Community 13 - "with"
Cohesion: 0.05
Nodes (40): concurrency, cancel-in-progress, group, env, NEXT_TELEMETRY_DISABLED, jobs, publish, target (+32 more)

### Community 14 - "Button"
Cohesion: 0.05
Nodes (109): Group, GroupDetail, GroupSettings(), addMember(), assign(), create(), run(), DashboardWidgets() (+101 more)

### Community 15 - "core/src/index.ts"
Cohesion: 0.06
Nodes (76): Context, authRouter, codeInput, emailInput, finishLogin(), finishMockLogin(), notificationPreference, notificationPreferencesInput (+68 more)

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

### Community 21 - "board-page.tsx"
Cohesion: 0.05
Nodes (40): BacklogCursor, BacklogPage(), moveIssue(), reload(), reorderIssue(), run(), Destination, TypeIcon() (+32 more)

### Community 22 - "ConfluenceClient"
Cohesion: 0.09
Nodes (14): AtlassianClient, AtlassianError, ConfluencePage, FetchLike, mapWithConcurrency(), parseRetryAfter(), retryable(), makeClient() (+6 more)

### Community 23 - "page-editor.tsx"
Cohesion: 0.07
Nodes (23): AncestorRow, AttachmentRow, authorName(), BacklinkRow, collectHeadings(), visit(), CommentRow, Heading (+15 more)

### Community 24 - "issue-list-page.tsx"
Cohesion: 0.06
Nodes (49): Cursor, DELIVERY_HOURS, DELIVERY_WEEKDAYS, formatDate(), formatDay(), GroupKey, isOverdue(), IssueListPage() (+41 more)

### Community 25 - "importers/package.json"
Cohesion: 0.08
Nodes (32): dependencies, @app/core@workspace:*, @app/db@workspace:*, @app/editor@workspace:*, @app/storage@workspace:*, drizzle-orm@0.45.4, zod@4.6.7, devDependencies (+24 more)

### Community 26 - "sprint1.integration.test.ts"
Cohesion: 0.09
Nodes (28): isoDate, sprintsRouter, escapeCell(), normalizeHeader(), parseCsv(), row(), CreatedResolvedPoint, SprintBurndownPoint (+20 more)

### Community 27 - "resolveProjectContext"
Cohesion: 0.07
Nodes (76): BrowseIssuePage(), dynamic, firstValue(), PageProps, safeReturnTo(), dynamic, PageProps, ProjectBacklogPage() (+68 more)

### Community 28 - "gantt.ts"
Cohesion: 0.12
Nodes (18): EPOCH, GANTT_PX_PER_DAY, GanttArrow, GanttIssue, GanttIssueRow, GanttLabelRow, GanttLayout, GanttLayoutOptions (+10 more)

### Community 29 - "Agent guide"
Cohesion: 0.20
Nodes (10): Agent guide, Always, Codebase graph (graphify), Commands, Conventions, graphify, Layout and dependency rules, Never (+2 more)

### Community 30 - "biome.json"
Cohesion: 0.08
Nodes (25): css, parser, files, includes, formatter, enabled, indentStyle, indentWidth (+17 more)

### Community 31 - "Page details"
Cohesion: 0.09
Nodes (22): `/admin/imports`, `/admin/imports/confluence`, `/admin/users`, `/dev/ui`, `/` Home, `/landing`, `/login` and `/login/verify`, `/notifications` (+14 more)

### Community 32 - "transaction.ts"
Cohesion: 0.08
Nodes (43): role, rolesRouter, event, webhooksRouter, ApiTokenScope, createApiToken(), hashToken(), resolveApiToken() (+35 more)

### Community 33 - "worker/src/index.ts"
Cohesion: 0.10
Nodes (28): COMMANDS, ConfluenceCliConfig, createAdmin(), databaseUrl(), importConfluence(), importJira(), JiraCliConfig, main() (+20 more)

### Community 34 - "Increment 3 — Functional depth (complete)"
Cohesion: 0.18
Nodes (10): Priority, 1. Worklogs (time tracking), 2. Board configuration, 3. Sprint reports, 4. Saved-filter subscriptions, 5. CSV import/export, Follow-ups, Increment 3 — Functional depth (complete) (+2 more)

### Community 35 - "confluence.ts"
Cohesion: 0.12
Nodes (18): attachmentSchema, commentSchema, ConfluenceAttachment, ConfluenceComment, ConfluenceDiscovery, ConfluencePageItem, ConfluenceSpace, ConfluenceVersion (+10 more)

### Community 36 - "TimelinePage"
Cohesion: 0.15
Nodes (13): addDays(), arrowGeometry(), diffDays(), nextMonth(), TimelinePage(), onBarKeyDown(), onBarPointerDown(), onHandlePointerDown() (+5 more)

### Community 37 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 38 - "profile/page.tsx"
Cohesion: 0.14
Nodes (16): ApiTokenSettings(), create(), reload(), revoke(), LocaleSelector(), NotificationPreferences(), dynamic, ProfileSettingsPage() (+8 more)

### Community 39 - "scripts"
Cohesion: 0.07
Nodes (28): scripts, app:url, boundaries, build, db:generate, db:migrate, db:reset, db:seed (+20 more)

### Community 40 - "editor/src/index.ts"
Cohesion: 0.12
Nodes (24): Editor extension review, Shipped, Editor extension review, AdfNode, adf, blockMarkdown(), blockTypes, docFromText() (+16 more)

### Community 41 - "web/package.json"
Cohesion: 0.12
Nodes (17): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/nprogress@^0.2.3, @types/react@19.3.3, @types/react-dom@19.3.0 (+9 more)

### Community 42 - "_app.ts"
Cohesion: 0.06
Nodes (54): deliverEmail(), getTransporter(), adminRouter, escapeHtml(), inviteEmail(), requireAdmin(), apiTokensRouter, attachmentsRouter (+46 more)

### Community 43 - "src/spaces.ts"
Cohesion: 0.27
Nodes (14): spacesRouter, addSpaceMember(), adminCount(), listSpaceMembers(), ReadExecutor, removeSpaceMember(), requireSpaceAccess(), setSpaceArchived() (+6 more)

### Community 44 - "package.json"
Cohesion: 0.10
Nodes (24): description, devDependencies, @axe-core/playwright@4.14.1, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, @playwright/test@1.65.2, postgres@4.2.0, turbo@2.11.13 (+16 more)

### Community 45 - "jira-import.ts"
Cohesion: 0.08
Nodes (34): recordImportItem(), ensurePlaceholderUser(), getUserByEmail(), placeholderEmail(), resolveAuthor(), discoverJira(), adfDoc(), applyJiraFieldValues() (+26 more)

### Community 46 - "parser.ts"
Cohesion: 0.05
Nodes (62): removeTerm(), Decisions, Evidence, Follow-ups, Shipped, Sprint 6 — search, palette, preferences, and screenshot tooling (closed), dateFields, equalityFields (+54 more)

### Community 47 - "adf.ts"
Cohesion: 0.16
Nodes (22): Imports, Deliberately deferred to Sprint 9, Evidence, Security notes, Shipped, Sprint 7 — timeline and importer foundation (closed), AdfMark, adfPlainText() (+14 more)

### Community 48 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 49 - "Jira flow comparison and UI fix list — 2026-12-04"
Cohesion: 0.14
Nodes (13): 1. Method, 2. Executive verdict, 3. Page-by-page comparison, 4. Where the current flow is actively wrong, 5. Fix list, 6. Recommended order, 7. What not to copy from Jira, 8. Success test (+5 more)

### Community 50 - "storage/package.json"
Cohesion: 0.13
Nodes (18): dependencies, uuidv7@1.2.1, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 51 - "worker/src/webhooks.ts"
Cohesion: 0.31
Nodes (7): BACKOFF_MINUTES, failDelivery(), nextAttempt(), sendWebhookDeliveries(), signature(), decryptWebhookSecret(), isPublicWebhookHost()

### Community 52 - "design-audit.mjs"
Cohesion: 0.16
Nodes (17): checkContrast(), checkRawColors(), contrastRatio(), main(), NON_TEXT_PAIRS, parseColor(), parseTokenBlocks(), RAW_COLOR_ALLOWLIST (+9 more)

### Community 53 - "issue-full-page.tsx"
Cohesion: 0.07
Nodes (30): Crumb(), DeletedIssue, DeletedIssueView(), IssueDocument(), IssueFullPage(), AppLoading(), IssueDetailPanel(), formatStamp() (+22 more)

### Community 54 - "release.mjs"
Cohesion: 0.11
Nodes (15): blocked, data, raw, child, env, fail(), git(), main() (+7 more)

### Community 55 - "Plan: fix the UI and make the flow Jira-like"
Cohesion: 0.15
Nodes (13): 1. Principle, 2. Target flow (what "Jira-like" means here), 3. Phases, 4. Order and dependencies, 5. Verification, 6. Model and effort, 7. Risks and decisions needed, Phase 1: entry points and context (P0) (+5 more)

### Community 56 - "9. Implementation log"
Cohesion: 0.06
Nodes (32): 1. Verdict, 2026-12-04 — Increment 14 complete (CLI-first), 2026-12-04 — Increment 2 Slice A, 2026-12-04 — Increment 2 Slice B, 2026-12-04 — Increment 2 Slice C, 2026-12-04 — Increment 2 Slice D, 2026-12-04 — Increment 3 complete, 2026-12-04 — Increment 4 complete (+24 more)

### Community 57 - "request.ts"
Cohesion: 0.36
Nodes (4): isLocale(), Locale, LOCALE_COOKIE_NAME, locales

### Community 58 - "src/imports.ts"
Cohesion: 0.20
Nodes (9): ImportOutcome, ImportProgressEvent, ImportSource, ImportStatus, ImportItem, importItems, ImportRun, importRuns (+1 more)

### Community 59 - "(app)/page.tsx"
Cohesion: 0.10
Nodes (23): DashboardsPage(), dynamic, HomeIssue, HomeNotification, HomePageItem, dynamic, WorkspaceLayout(), greetingKey() (+15 more)

### Community 60 - "Mock server"
Cohesion: 0.20
Nodes (9): Direct Next.js startup, Mock e2e, Mock server, Sign in, Start it, Stop or reset, Troubleshooting, What is seeded (+1 more)

### Community 61 - "UI audit: Jira-style flow and current problems"
Cohesion: 0.20
Nodes (9): 1. Goal, 2. What is there now, 3. Problems, by priority, 4. Suggested order of work, 5. Model recommendation, P0: flow breaks from Jira, P1: layout and component quality, P2: navigation and polish (+1 more)

### Community 62 - "Increment 14 — Jira Cloud importer (CLI-first complete)"
Cohesion: 0.29
Nodes (7): CLI, Discovery and dry run, Follow-ups, Import behavior, Increment 14 — Jira Cloud importer (CLI-first complete), Mapping, Verification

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
Cohesion: 0.07
Nodes (63): CommandPalette(), go(), openResult(), PaletteProject, PaletteSearchResult, readRecent(), RecentItem, resultHref() (+55 more)

### Community 72 - "ci.yml"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, name, on, pull_request, push, permissions (+3 more)

### Community 73 - "src/automation.ts"
Cohesion: 0.07
Nodes (44): automationRouter, condition, conditions, priority, ruleFields, trigger, AutomationActor, AutomationCondition (+36 more)

### Community 74 - "sprint5.spec.ts"
Cohesion: 0.20
Nodes (13): onePixelPng, clearRateLimits(), createTestUser(), inviteTestUser(), upsertTestUser(), MailpitAddress, MailpitDetail, MailpitList (+5 more)

### Community 75 - "README.md"
Cohesion: 0.25
Nodes (8): Commands, Layout, Prerequisites, Quick start, Releases and Docker, Scope, Status, Vectorize

### Community 76 - "Architecture"
Cohesion: 0.15
Nodes (13): Architecture, Authentication and sessions, Authorization, Background jobs, Deployment, Domain model, Files, Quality gates (+5 more)

### Community 77 - "Confluence migration guide"
Cohesion: 0.15
Nodes (12): Commit, Confluence migration guide, Dry run, Mapping config, Not imported, Performance, Placeholder users, Prerequisites (+4 more)

### Community 78 - "SpaceHome"
Cohesion: 0.37
Nodes (11): SpaceHome(), childrenOf(), createPage(), dropOn(), indent(), move(), moveDown(), moveUp() (+3 more)

### Community 79 - "getDb"
Cohesion: 0.09
Nodes (30): dynamic, GET(), AdminGroupsPage(), dynamic, dynamic, LayoutProps, SpaceLayout(), dynamic (+22 more)

### Community 80 - "Codebase audit — 2026-12-03"
Cohesion: 0.17
Nodes (11): Codebase audit — 2026-12-03, Correctness and data integrity, Critical findings fixed, Database and queries, Importer, Progress, Remaining limitations, Scope (+3 more)

### Community 81 - "errors.ts"
Cohesion: 0.09
Nodes (20): CreateAttachmentInput, Action, adminActions, editorActions, highestRole(), ResourceContext, ResourceKind, Role (+12 more)

### Community 82 - "UI guide — how the interface behaves"
Cohesion: 0.18
Nodes (11): 1. Tokens are the only source of truth, 2. Layout system, 3. Component states, 4. Keyboard model, 5. English and Japanese are equal layout cases, 6. Status, type, and people — the shared visual language, 7. Do / Don't, App-level classes (+3 more)

### Community 83 - "sprint1.spec.ts"
Cohesion: 0.23
Nodes (11): beginLogin(), escapeRegExp(), LoginMail, MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, parseLoginMail() (+3 more)

### Community 84 - "env"
Cohesion: 0.17
Nodes (12): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+4 more)

### Community 85 - "db/src/schema.ts"
Cohesion: 0.02
Nodes (88): ApiIdempotencyKey, apiIdempotencyKeys, ApiToken, apiTokens, AuditEvent, auditEvents, AutomationRule, AutomationRuleRun (+80 more)

### Community 86 - "Explicitly deferred work"
Cohesion: 0.17
Nodes (12): Agile, roadmap, and reporting, AI, CSV and data operations, Enterprise identity and governance, Explicitly deferred work, Jira import, Knowledge and editor, Notifications and scheduled delivery (+4 more)

### Community 87 - "storage.ts"
Cohesion: 0.35
Nodes (18): addMark(), blockNode(), blockNodes(), elementChildren(), findDescendant(), imageBlock(), inlineNodes(), isElement() (+10 more)

### Community 88 - "utils.ts"
Cohesion: 0.18
Nodes (16): beginLogin(), decodeBase32(), escapeRegExp(), hasMailFor(), LoginMail, MailpitAddress, MailpitDetail, MailpitList (+8 more)

### Community 89 - "landing/page.tsx"
Cohesion: 0.18
Nodes (12): issues, LandingProductDemo(), onTabKeyDown(), selectTab(), TabId, tabs, compareRows, dynamic (+4 more)

### Community 90 - "compilerOptions"
Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, incremental, jsx, noEmit, paths, plugins, exclude (+2 more)

### Community 91 - "Contributing to Vectorize"
Cohesion: 0.17
Nodes (12): Before you start, Branches and commits, Checks, Contributing to Vectorize, Delivery gates, Documentation, Migrations, Pull request checklist (+4 more)

### Community 92 - "Docker deployment"
Cohesion: 0.18
Nodes (11): 1. Create `.env`, 2. Start, 3. Migrations, 4. Scheduler, 5. Backups, Docker deployment, Image limitations, Multi-replica limitations (+3 more)

### Community 93 - "Vercel deployment"
Cohesion: 0.18
Nodes (9): Deploy recipe, Environment currently set, Known Vercel limitations, Needs verification/action from the owner, Vercel deployment, What is deployed, Follow-ups (moved out of the sprint), Security notes (+1 more)

### Community 94 - "routers/issues.ts"
Cohesion: 0.13
Nodes (29): createInput, estimateValue, fieldValuesInput, isoDate, issuePriority, issuesRouter, issueType, nullableId (+21 more)

### Community 95 - "new-project-dialog.tsx"
Cohesion: 0.17
Nodes (16): CreateProjectForm(), onNameChange(), NewProjectDialog(), WorkflowId, Access, NewSpaceDialog(), defaultRoleForAccess(), normalizeProjectKey() (+8 more)

### Community 96 - "EmptyState"
Cohesion: 0.07
Nodes (36): badgeClass(), csvCell(), ImportRun, ImportRuns(), downloadReport(), RunStats, AdminImportsPage(), dynamic (+28 more)

### Community 97 - "db/src/index.ts"
Cohesion: 0.06
Nodes (59): notificationsRouter, emailTick(), markEmailed(), PendingNotification, sendCoalescedNotifications(), sendCoalescedNotificationsOnce(), sendNotificationDigests(), DEFAULT_PREFERENCES (+51 more)

### Community 98 - "devDependencies"
Cohesion: 0.22
Nodes (9): devDependencies, @tiptap/html@3.35.1, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, @tiptap/html, @types/node, typescript (+1 more)

### Community 99 - "caddy"
Cohesion: 0.20
Nodes (10): depends_on, environment, image, ports, restart, volumes, web, DOMAIN (+2 more)

### Community 100 - "web/package.json"
Cohesion: 0.06
Nodes (45): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/editor@workspace:*, @app/mock-db@workspace:*, @app/storage@workspace:*, @app/ui@workspace:* (+37 more)

### Community 101 - "Increment 6 — Automation depth (complete)"
Cohesion: 0.29
Nodes (7): Actions, Conditions, Follow-ups, Increment 6 — Automation depth (complete), Preview and audit, Triggers, Verification

### Community 102 - "security.ts"
Cohesion: 0.12
Nodes (23): permissionsRouter, role, scheme, effectiveRole(), addSecurityLevelMember(), canViewIssueSecurity(), createSecurityLevel(), deleteSecurityLevel() (+15 more)

### Community 103 - "Increment 7 — Issue security and permission schemes (complete)"
Cohesion: 0.33
Nodes (6): Access review and group grants, Follow-ups, Increment 7 — Issue security and permission schemes (complete), Issue security levels, Permission schemes, Verification

### Community 104 - "Sprint 5 — spaces, pages, and the wiki half (closed)"
Cohesion: 0.33
Nodes (5): Design review notes, Follow-ups (still out of scope), Security notes, Shipped, Sprint 5 — spaces, pages, and the wiki half (closed)

### Community 105 - "Known limitations"
Cohesion: 0.29
Nodes (7): Confluence importer, Docker deployment, Known limitations, Operations / security follow-ups, Product / v1 scope, Storage / files, Vercel deployment

### Community 106 - "Increment 12 — Agile and reporting depth (complete)"
Cohesion: 0.29
Nodes (6): Created versus resolved report, Epic swimlanes, Follow-ups, Increment 12 — Agile and reporting depth (complete), Saved board views, Verification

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
Cohesion: 0.13
Nodes (15): Accounts and access, Collaboration and platform, Explicitly not in v1, Features, Files and editor, Imports and administration, Issue views, Notifications and email (+7 more)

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

### Community 120 - "[key]/export/route.ts"
Cohesion: 0.11
Nodes (22): dynamic, GET(), parseRange(), RouteProps, dynamic, POST(), dynamic, GET() (+14 more)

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

### Community 127 - "mock-db/src/index.ts"
Cohesion: 0.13
Nodes (15): createMockDatabase(), migrate(), migrationsFolder, pageBody(), postgresJsCompatible(), seed(), contentDisposition(), sha256() (+7 more)

### Community 128 - "createSpace"
Cohesion: 0.48
Nodes (7): access(), addMember(), createUser(), setup(), setupPage(), setupSpace(), createSpace()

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

### Community 146 - "next.config.ts"
Cohesion: 0.40
Nodes (3): nextConfig, rootPackage, withNextIntl

### Community 147 - "screenshots.ts"
Cohesion: 0.33
Nodes (10): applyTheme(), capture(), isUp(), MailpitMessage, main(), OUTPUT, ROOT, signIn() (+2 more)

### Community 148 - "confluence-import.ts"
Cohesion: 0.10
Nodes (30): getAttachmentByExternalId(), createImportRun(), deleteImportSecret(), publishImportEvent(), saveImportSecret(), updateImportRun(), getPageCommentByExternalId(), getPageByExternalId() (+22 more)

### Community 150 - "OtpInput"
Cohesion: 0.17
Nodes (15): TotpLoginForm(), onSubmit(), submitCode(), isRateLimited(), LoginForm(), requestLink(), submitCode(), verifyCode() (+7 more)

### Community 151 - "Jira parity program"
Cohesion: 0.67
Nodes (3): Increment status, Jira parity program, Remaining program work

### Community 152 - "Increment 10 — API hardening and attachments (complete)"
Cohesion: 0.25
Nodes (7): Attachments, Bulk operations, Follow-ups, Idempotency, Increment 10 — API hardening and attachments (complete), Rate limiting, Verification

### Community 153 - "src/issues.ts"
Cohesion: 0.08
Nodes (37): JP-AC-06 — Summary counts, 2026-12-04 — Slice 2, 2026-12-04 — Slice A, applyIssueFieldValues(), customFieldSearchText(), issueCustomSearchText(), resolveIssueType(), validateIssueFieldValues() (+29 more)

### Community 158 - "Graph Report - Vectorize  (2026-12-04)"
Cohesion: 0.22
Nodes (8): Community Hubs (Navigation), Corpus Check, Graph Freshness, Graph Report - Vectorize  (2026-12-04), Import Cycles, Knowledge Gaps, Suggested Questions, Summary

### Community 159 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, test, typecheck

### Community 160 - "Increment 15 — Jira import completion (complete)"
Cohesion: 0.29
Nodes (7): Admin config builder, Cancellation and resume, Custom fields, Follow-ups, Increment 15 — Jira import completion (complete), Verification, Worklogs

### Community 161 - "M2 hardening slice"
Cohesion: 0.25
Nodes (7): Closed in this slice, Fourth hardening slice — drag, live updates, large seed, M2 hardening slice, Second hardening slice — table view, Still open from S2/S3, Third hardening slice — table polish and trash purge, Verification

### Community 162 - "theme-provider.tsx"
Cohesion: 0.24
Nodes (7): applyTheme(), ResolvedTheme, systemTheme(), ThemeContext, ThemeContextValue, ThemePreference, ThemeProvider()

### Community 163 - "Increment 5 — Creation automation (complete)"
Cohesion: 0.25
Nodes (7): Authorization, Execution rules, Follow-ups, Increment 5 — Creation automation (complete), Scope, UI, Verification

### Community 164 - "layoutGantt"
Cohesion: 0.25
Nodes (7): `/p/[key]/timeline` — Timeline/Gantt, isMilestone(), layoutGantt(), pushIssue(), spanFor(), layout(), todayUtcDay()

### Community 166 - "Jira parity acceptance criteria — Increment 1"
Cohesion: 0.15
Nodes (13): Conventions, Jira parity acceptance criteria — Increment 1, JP-AC-01 — Create issue from anywhere, JP-AC-02 — Issue continuity and project context, JP-AC-03 — Issue detail fields, JP-AC-04 — List row surfaces, JP-AC-05 — Board and backlog surfaces, JP-AC-07 — Navigation cleanup (+5 more)

### Community 167 - "Increment 4 — Collaboration and platform (complete)"
Cohesion: 0.25
Nodes (7): 1. Notification completion, 2. Cross-project dashboard, 3. Groups and access grants, 4. Read-only public API and tokens, Follow-ups, Increment 4 — Collaboration and platform (complete), Verification

### Community 168 - "Sprint 2 — demo, retro, and security review"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 2 scope), Sprint 2 — demo, retro, and security review, Test evidence, What shipped

### Community 169 - "Increment 8 — Write API and OpenAPI (complete)"
Cohesion: 0.29
Nodes (7): Endpoints, Errors and limits, Follow-ups, Increment 8 — Write API and OpenAPI (complete), OpenAPI, Verification, Write behavior

### Community 170 - "timeline-page.tsx"
Cohesion: 0.12
Nodes (14): BarControls, DragMode, DragState, GanttRowLabel(), nextQuarter(), renderBar(), tentativeSpan(), TypeIcon() (+6 more)

### Community 171 - "rank.ts"
Cohesion: 0.39
Nodes (9): moveIssue(), BASE, generateKeyBetween(), generateNKeysBetween(), isValidRank(), nextRankForProject(), rankToValue(), rebalanceRanks() (+1 more)

### Community 180 - "next-intl"
Cohesion: 0.05
Nodes (50): Event, AdminUser, AdminUsers(), PlaceholderRow(), InviteForm(), AdminUsersPage(), dynamic, NotificationRow (+42 more)

### Community 184 - "Increments 16–23 — Enterprise, platform, and polish (shipped surface)"
Cohesion: 0.18
Nodes (10): 16 — Custom roles and access defaults, 17 — Audit log, 18 — Jira import polish, 19 — Platform hardening, 20 — Agile and release surfaces, 21 — Time and reporting, 22 — Query depth, 23 — CSV and notifications (+2 more)

### Community 185 - "newId"
Cohesion: 0.12
Nodes (32): filtersRouter, groupsRouter, requireAdmin(), sendFilterDigests(), createSavedFilter(), deleteSavedFilter(), listSavedFilters(), updateSavedFilter() (+24 more)

### Community 186 - "Sprint 9 — Confluence Cloud importer (closed)"
Cohesion: 0.29
Nodes (6): Demo, Follow-ups, Retros, Security review, Shipped, Sprint 9 — Confluence Cloud importer (closed)

### Community 188 - "roles/page.tsx"
Cohesion: 0.38
Nodes (6): dynamic, PageProps, RoleSettings(), create(), reload(), run()

### Community 190 - "Increment 13 — Query and filter depth (complete)"
Cohesion: 0.29
Nodes (6): Custom-field filters, Delivery scheduling, Follow-ups, Increment 13 — Query and filter depth (complete), Shared filter subscriptions, Verification

### Community 191 - "Confluence: what is not imported"
Cohesion: 0.40
Nodes (4): Confluence: what is not imported, Not imported, Related, What happens to unsupported content

### Community 192 - "Increment 9 — Webhooks (complete)"
Cohesion: 0.33
Nodes (5): Follow-ups, Increment 9 — Webhooks (complete), Network exception, Scope, Verification

### Community 193 - "isAppError"
Cohesion: 0.16
Nodes (13): dynamic, GET(), dynamic, POST(), exportIssuesCsv(), importIssuesCsv(), isAppError(), captureError() (+5 more)

### Community 195 - "Increment 11 — Dashboard gadgets (complete)"
Cohesion: 0.40
Nodes (4): Follow-ups, Increment 11 — Dashboard gadgets (complete), Verification, Widgets

### Community 196 - "Pages and features to display"
Cohesion: 0.40
Nodes (5): APIs that support pages, Demo sequence, Page map, Pages and features to display, Screenshot set

### Community 198 - "settings/layout.tsx"
Cohesion: 0.50
Nodes (4): dynamic, LayoutProps, ProjectSettingsLayout(), SettingsNav()

### Community 201 - "server/db.ts"
Cohesion: 0.09
Nodes (31): dynamic, GET(), mockEventStream(), WorkspaceEvent, handler(), dynamic, GET(), dynamic (+23 more)

### Community 204 - "SecurityLevelSettings"
Cohesion: 0.70
Nodes (5): SecurityLevelSettings(), addMember(), create(), reload(), run()

### Community 205 - "next"
Cohesion: 0.06
Nodes (25): dynamic, priority, AuditList(), AdminAuditPage(), dynamic, JiraMappingBuilder(), AdminJiraImportPage(), dynamic (+17 more)

### Community 206 - "environment"
Cohesion: 0.67
Nodes (4): STORAGE_DRIVER, STORAGE_LOCAL_PATH, environment, environment

## Knowledge Gaps
- **2 isolated node(s):** `RFC-6238`, `RFC-6238`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1735 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Graph Report - Vectorize  (2026-12-04)` connect `Graph Report - Vectorize  (2026-12-04)` to `Communities (194 total, 37 thin omitted)`, `resolveProjectContext`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `AppError` (e.g. with `Conventions` and `Rules of the codebase`) actually correct?**
  _`AppError` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `RFC-6238`, `RFC-6238` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Communities (194 total, 37 thin omitted)` be split into smaller, more focused modules?**
  _Cohesion score 0.012269938650306749 - nodes in this community are weakly interconnected._
- **Why does `Communities (188 total, 26 thin omitted)` connect `Communities (194 total, 37 thin omitted)` to `Graph Report - Vectorize  (2026-12-04)`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `getDb()` (e.g. with `God Nodes (most connected - your core abstractions)` and `Suggested Questions`) actually correct?**
  _`getDb()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `getIssueDetail` be split into smaller, more focused modules?**
  _Cohesion score 0.09208523592085235 - nodes in this community are weakly interconnected._