# Graph Report - Vectorize  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3089 nodes · 6797 edges · 202 communities (161 shown, 41 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 164 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `595a3866`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- core/src/index.ts
- Communities (194 total, 37 thin omitted)
- service.ts
- db/src/index.ts
- src/issues.ts
- src/pages.ts
- ref_react
- issue-full-page.tsx
- confluence-import.ts
- db/src/schema.ts
- _app.ts
- editor/package.json
- ui/package.json
- with
- sql.ts
- editor/src/index.ts
- P1 — credible Jira replacement
- db/package.json
- context.ts
- core/package.json
- worker/package.json
- timeline-page.tsx
- ConfluenceClient
- page-editor.tsx
- importers/src/index.ts
- importers/package.json
- button.tsx
- can
- issue-list-page.tsx
- core/src/notifications.ts
- biome.json
- Page details
- confluence-import.integration.test.ts
- worker/src/index.ts
- getDb
- Project Plan — Part IV-a: UI Layouts for the Main Pages
- ui/src/index.ts
- postgres
- Project Plan — Part IV: Design System (section 8)
- scripts
- sprint1.integration.test.ts
- web/package.json
- board-page.tsx
- app-shell.tsx
- package.json
- gantt.ts
- src/projects.ts
- adf.ts
- config/package.json
- storage.ts
- storage/package.json
- dependencies
- cn
- src/spaces.ts
- placeholder-users.ts
- useIssueDetail
- src/env.ts
- rank.ts
- src/imports.ts
- src/sprints.ts
- Project Plan — Part I: Foundations
- Project Plan — Part III: Importers — Confluence Cloud in v1, Jira Cloud post-v1 (section 7)
- Release guide
- with
- compilerOptions
- search-page-client.tsx
- theme-provider.tsx
- docs/package.json
- tasks
- (app)/page.tsx
- 6. Feature specifications
- ci.yml
- export/route.ts
- SpaceHome
- README.md
- Architecture
- Confluence migration guide
- Features
- Agent guide
- Codebase audit — 2026-12-03
- Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task
- UI guide — how the interface behaves
- sprint1.spec.ts
- env
- Graph Report - Vectorize  (2026-12-02)
- projects-table.tsx
- search.integration.test.ts
- seed.ts
- landing/page.tsx
- compilerOptions
- Contributing to Vectorize
- Docker deployment
- Vercel deployment
- Project Plan — Part X: Appendices (section 14)
- auth.ts
- search/search.ts
- FixtureConfluenceSource
- src/comments.ts
- caddy
- storageToDoc
- Project Plan — Part V-a: Phase-by-Phase Roadmap
- 15. AI-assisted development and tooling
- sprint5.spec.ts
- admin-users.tsx
- import-runs.tsx
- Sprint 1 — demo, retro, and security review
- scheduler
- volumes
- web
- Project Plan — Part VII: Open Source Setup (section 11)
- jobs
- Confluence 移行ガイド（日本語）
- confluence/page.tsx
- space-home.tsx
- migrate
- postgres
- Known limitations
- Project Plan — Part VI: Ways of Working and Quality (section 10)
- M2 hardening slice
- Sprint 2 — demo, retro, and security review
- Sprint 3 — board, backlog, sprints, ranks
- docker
- postgres
- tokenize.ts
- WorkflowEditor
- executeConfluenceImport
- layoutGantt
- Project Plan — Part XII: Post-v1 and v2 plan
- e2e
- tsconfig.base.json
- ui/tsconfig.json
- worker/tsconfig.json
- Sprint 5 — spaces, pages, and the wiki half (closed)
- verify/page.tsx
- tokens.ts
- steps
- core/tsconfig.json
- db/tsconfig.json
- editor/tsconfig.json
- importers/tsconfig.json
- storage/tsconfig.json
- scripts
- healthcheck
- Contributing
- worker/src/notifications.ts
- Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)
- Project Plan — complete document set
- @playwright/test
- @dnd-kit/core
- settings
- environment
- Project Plan — Part VIII: Risks (section 12)
- backup.sh
- docs/index.md
- pnpm-workspace.yaml
- web/AGENTS.md
- @app/config@workspace:*
- @app/editor@workspace:*
- @dnd-kit/sortable
- @dnd-kit/utilities
- dotenv@18.0.10
- file-type
- lucide-react@1.86.0
- postgres@4.2.0
- react@19.3.1
- react-dom@19.3.1
- @tiptap/core@3.35.1
- @tiptap/html@3.35.1
- @tiptap/react
- zod@4.6.7
- CLAUDE.md
- .claude/skills/design-system-review/SKILL.md
- .claude/skills/importer-fixture/SKILL.md
- .claude/skills/importer-idempotency/SKILL.md
- .opencode/skills/design-system-review/SKILL.md
- .opencode/skills/importer-fixture/SKILL.md
- .opencode/skills/importer-idempotency/SKILL.md
- tokenizeForSearch
- setupIssueProject
- Sprint 9 — Confluence Cloud importer (closed)
- ui/page.tsx
- Sprint 6 — search, palette, preferences, and screenshot tooling (closed)
- avatar.tsx
- BacklogPage
- Confluence: what is not imported
- AtlassianClientOptions
- engines
- ConfluenceClient
- trash/page.tsx
- 3. Architecture and repository layout
- src/files.ts
- Pages and features to display
- 4. Conventions and configuration
- visit

## God Nodes (most connected - your core abstractions)
1. `Communities (194 total, 37 thin omitted)` - 158 edges
2. `AppError` - 123 edges
3. `next` - 59 edges
4. `newId()` - 56 edges
5. `can()` - 55 edges
6. `getDb()` - 50 edges
7. `getSessionAuth()` - 50 edges
8. `next-intl` - 42 edges
9. `cn()` - 37 edges
10. `resolveProjectContext()` - 32 edges

## Surprising Connections (you probably didn't know these)
- `Conventions` --references--> `AppError`  [INFERRED]
  AGENTS.md → packages/core/src/errors.ts
- `Rules of the codebase` --references--> `AppError`  [INFERRED]
  CONTRIBUTING.md → packages/core/src/errors.ts
- `Error and transaction conventions` --references--> `AppError`  [INFERRED]
  docs/architecture.md → packages/core/src/errors.ts
- `6.9 Comments` --references--> `validateDoc()`  [INFERRED]
  docs/plan/06-feature-specifications.md → packages/editor/src/validate.ts
- `Search` --references--> `tokenizeForSearch()`  [INFERRED]
  docs/architecture.md → packages/core/src/search/tokenize.ts

## Import Cycles
- None detected.

## Communities (202 total, 41 thin omitted)

### Community 0 - "core/src/index.ts"
Cohesion: 0.11
Nodes (41): category, rules, workflowsRouter, notifyIssueWatchers(), getPageByExternalId(), defaultRoleForAccess(), PROJECT_KEY_PATTERN, RESERVED_PROJECT_KEYS (+33 more)

### Community 1 - "Communities (194 total, 37 thin omitted)"
Cohesion: 0.01
Nodes (158): Communities (194 total, 37 thin omitted), Community 0 - "core/src/index.ts", Community 100 - "storageToDoc", Community 101 - "Project Plan — Part V-a: Phase-by-Phase Roadmap", Community 102 - "15. AI-assisted development and tooling", Community 103 - "sprint5.spec.ts", Community 104 - "admin-users.tsx", Community 105 - "import-runs.tsx" (+150 more)

### Community 2 - "service.ts"
Cohesion: 0.18
Nodes (19): buildLoginEmail(), completeLogin(), consumeToken(), emailDomain(), enforceVerifyLimit(), escapeHtml(), invalidLoginError(), isEmailDomainAllowed() (+11 more)

### Community 3 - "db/src/index.ts"
Cohesion: 0.15
Nodes (15): createAttachment(), CreateAttachmentInput, getAttachmentByExternalId(), listAttachmentsForPages(), softDeleteAttachment(), IssueEventInput, ProjectEvent, RateLimitInput (+7 more)

### Community 4 - "src/issues.ts"
Cohesion: 0.07
Nodes (52): createInput, estimateValue, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail() (+44 more)

### Community 5 - "src/pages.ts"
Cohesion: 0.11
Nodes (53): body, pagesRouter, listPageAttachments(), assertCan(), newId(), recordImportItem(), ensurePageWatcher(), isWatchingPage() (+45 more)

### Community 6 - "ref_react"
Cohesion: 0.07
Nodes (32): NotificationRow, NotificationsPage(), relativeTime(), StatusCategory, WorkflowStatus, WorkflowTransition, DeletedIssue, Access (+24 more)

### Community 7 - "issue-full-page.tsx"
Cohesion: 0.10
Nodes (31): Crumb(), DeletedIssue, DeletedIssueView(), IssueDocument(), IssueFullPage(), Destination, IssueDetailPanel(), RichContent() (+23 more)

### Community 8 - "confluence-import.ts"
Cohesion: 0.08
Nodes (6): ConfluenceImportInput, ConfluenceImportResult, Counters, orderPages(), visit(), publish()

### Community 9 - "db/src/schema.ts"
Cohesion: 0.05
Nodes (41): bytea, citext, comments, entityLinks, ImportSecret, inet, issueEvents, issueKeyAliases (+33 more)

### Community 10 - "_app.ts"
Cohesion: 0.10
Nodes (24): requireProjectAccess(), requireProjectView(), adminRouter, requireAdmin(), attachmentsRouter, filtersRouter, importsRouter, requireAdmin() (+16 more)

### Community 11 - "editor/package.json"
Cohesion: 0.06
Nodes (43): dependencies, node-html-parser@7.0.1, @tiptap/core@3.35.1, @tiptap/extension-highlight@3.35.1, @tiptap/extension-image@3.35.1, @tiptap/extension-placeholder@3.35.1, @tiptap/extension-table@3.35.1, @tiptap/extension-task-item@3.35.1 (+35 more)

### Community 12 - "ui/package.json"
Cohesion: 0.06
Nodes (47): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, cmdk@^1.1.1, lucide-react@1.86.0, @radix-ui/react-dialog@^1.3.1, @radix-ui/react-dropdown-menu@^2.2.1, @radix-ui/react-slot@^1.5.0 (+39 more)

### Community 13 - "with"
Cohesion: 0.05
Nodes (40): concurrency, cancel-in-progress, group, env, NEXT_TELEMETRY_DISABLED, jobs, publish, target (+32 more)

### Community 14 - "sql.ts"
Cohesion: 0.10
Nodes (36): updateQuery(), dateFields, equalityFields, fieldSet, isFieldOperator(), IssueQuery, isWhitespace(), orderedFields (+28 more)

### Community 15 - "editor/src/index.ts"
Cohesion: 0.10
Nodes (28): Editor extension review, 6.7 Rich text editor (issues, comments, pages), 7.4 Content conversion, Sprint 4 — Editor, comments, notifications, files (weeks 7–8), 10.4 Testing strategy, 15.3 Recommended developer tools, 15.4 AI skills, subagents, hooks and MCP servers, Shipped (+20 more)

### Community 16 - "P1 — credible Jira replacement"
Cohesion: 0.05
Nodes (39): 1. What “Jira standard” means here, 2. Current baseline, 3. Capability matrix, 4.0 Priority summary, 4.10 Query language parity, 4.11 Automation, 4.12 Groups, roles, and issue security, 4.13 Public REST API and webhooks (+31 more)

### Community 17 - "db/package.json"
Cohesion: 0.07
Nodes (37): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+29 more)

### Community 18 - "context.ts"
Cohesion: 0.18
Nodes (8): handler(), AuthContext, clientIp(), createContext(), AuthSettings, SESSION_COOKIE_NAME, Session, User

### Community 19 - "core/package.json"
Cohesion: 0.07
Nodes (35): dependencies, @app/db@workspace:*, @app/editor@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, fast-check@^4.11.0, testcontainers@12.2.2 (+27 more)

### Community 20 - "worker/package.json"
Cohesion: 0.08
Nodes (34): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/importers@workspace:*, @app/storage@workspace:*, drizzle-orm@0.45.4, nodemailer@10.6.3 (+26 more)

### Community 21 - "timeline-page.tsx"
Cohesion: 0.09
Nodes (22): addDays(), arrowGeometry(), BarControls, diffDays(), DragMode, DragState, GanttRowLabel(), nextMonth() (+14 more)

### Community 22 - "ConfluenceClient"
Cohesion: 0.15
Nodes (10): AtlassianClient, AtlassianError, ConfluencePage, FetchLike, mapWithConcurrency(), parseRetryAfter(), retryable(), makeClient() (+2 more)

### Community 23 - "page-editor.tsx"
Cohesion: 0.08
Nodes (16): AncestorRow, AttachmentRow, authorName(), BacklinkRow, collectHeadings(), visit(), CommentRow, Heading (+8 more)

### Community 24 - "importers/src/index.ts"
Cohesion: 0.18
Nodes (17): attachmentSchema, commentSchema, ConfluenceAttachment, ConfluenceComment, ConfluenceDiscovery, ConfluencePageItem, ConfluenceSpace, ConfluenceVersion (+9 more)

### Community 25 - "importers/package.json"
Cohesion: 0.09
Nodes (30): dependencies, @app/core@workspace:*, @app/db@workspace:*, @app/editor@workspace:*, @app/storage@workspace:*, zod@4.6.7, devDependencies, testcontainers@12.2.2 (+22 more)

### Community 26 - "button.tsx"
Cohesion: 0.53
Nodes (4): Button, ButtonProps, buttonVariants, IconButtonProps

### Community 27 - "can"
Cohesion: 0.19
Nodes (28): BrowseIssuePage(), dynamic, PageProps, dynamic, PageProps, ProjectBacklogPage(), dynamic, PageProps (+20 more)

### Community 28 - "issue-list-page.tsx"
Cohesion: 0.10
Nodes (17): Cursor, formatDate(), formatDay(), GroupKey, isOverdue(), IssueListPage(), inlineStatus(), inlineUpdate() (+9 more)

### Community 29 - "core/src/notifications.ts"
Cohesion: 0.14
Nodes (25): notificationsRouter, DEFAULT_PREFERENCES, defaultNotificationPreferences(), disabledInAppNotificationTypes(), EmailMode, emailModeForNotificationTypes(), getNotificationPreferences(), isEmailMode() (+17 more)

### Community 30 - "biome.json"
Cohesion: 0.08
Nodes (25): css, parser, files, includes, formatter, enabled, indentStyle, indentWidth (+17 more)

### Community 31 - "Page details"
Cohesion: 0.10
Nodes (21): `/admin/imports`, `/admin/imports/confluence`, `/admin/users`, `/dev/ui`, `/` Home, `/landing`, `/login` and `/login/verify`, `/notifications` (+13 more)

### Community 33 - "worker/src/index.ts"
Cohesion: 0.21
Nodes (26): COMMANDS, ConfluenceCliConfig, createAdmin(), databaseUrl(), main(), migrate(), msUntilNextUtcHour(), printHelp() (+18 more)

### Community 34 - "getDb"
Cohesion: 0.09
Nodes (41): dynamic, GET(), WorkspaceEvent, dynamic, POST(), dynamic, GET(), dynamic (+33 more)

### Community 35 - "Project Plan — Part IV-a: UI Layouts for the Main Pages"
Cohesion: 0.09
Nodes (22): 8a.10 Issue detail, 8a.11 Spaces and page view, 8a.12 Search and command palette, 8a.13 Notifications, 8a.14 Project settings, 8a.15 Admin, 8a.16 Profile and preferences, 8a.17 Shared overlays (+14 more)

### Community 36 - "ui/src/index.ts"
Cohesion: 0.19
Nodes (25): PrimitivesGallery(), initials(), UserMenu(), Dialog, DialogClose, DialogContent, DialogContentProps, DialogDescription (+17 more)

### Community 37 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 38 - "Project Plan — Part IV: Design System (section 8)"
Cohesion: 0.10
Nodes (21): 8.10 Implementation and theming, 8.11 Acceptance criteria, 8.1 Intent, 8.2.1 Color — neutral ramp, 8.2.2 Color — accent ramp, 8.2.3 Semantic colors, 8.2.4 Spacing, radius, elevation, z-index, 8.2.5 Fixed dimensions (+13 more)

### Community 39 - "scripts"
Cohesion: 0.10
Nodes (21): scripts, boundaries, build, db:generate, db:migrate, db:seed, db:seed:large, dev (+13 more)

### Community 41 - "web/package.json"
Cohesion: 0.14
Nodes (19): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/react@19.3.3, @types/react-dom@19.3.0, typescript@5.9.3 (+11 more)

### Community 42 - "board-page.tsx"
Cohesion: 0.19
Nodes (13): BoardCard(), BoardColumn(), BoardPage(), move(), onDragEnd(), reload(), formatDay(), isOverdue() (+5 more)

### Community 43 - "app-shell.tsx"
Cohesion: 0.18
Nodes (15): AppShell(), NavItem(), primaryNav, useMediaQuery(), PaletteProject, NotificationBell(), useTheme(), ThemeToggle() (+7 more)

### Community 44 - "package.json"
Cohesion: 0.13
Nodes (19): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3, vitest@5.1.2 (+11 more)

### Community 45 - "gantt.ts"
Cohesion: 0.11
Nodes (22): onBarKeyDown(), EPOCH, formatUtcDay(), GANTT_PX_PER_DAY, GanttArrow, GanttIssue, GanttIssueRow, GanttLabelRow (+14 more)

### Community 46 - "src/projects.ts"
Cohesion: 0.25
Nodes (11): CreateProjectForm(), onNameChange(), WorkflowId, Access, NewSpaceDialog(), normalizeProjectKey(), ProjectAccess, ProjectKeyError (+3 more)

### Community 47 - "adf.ts"
Cohesion: 0.14
Nodes (24): Imports, Imports and administration, Deliberately deferred to Sprint 9, Evidence, Security notes, Shipped, Sprint 7 — timeline and importer foundation (closed), AdfMark (+16 more)

### Community 48 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 49 - "storage.ts"
Cohesion: 0.30
Nodes (20): addMark(), blockNode(), blockNodes(), elementChildren(), findDescendant(), imageBlock(), inlineNodes(), isElement() (+12 more)

### Community 50 - "storage/package.json"
Cohesion: 0.13
Nodes (18): dependencies, uuidv7@1.2.1, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 51 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, @app/core@workspace:*, @app/db@workspace:*, @app/storage@workspace:*, @app/ui@workspace:*, isomorphic-dompurify@4.9.0, next@16.4.6, next-intl@4.16.2 (+10 more)

### Community 52 - "cn"
Cohesion: 0.18
Nodes (21): CommandPalette(), go(), openResult(), PaletteSearchResult, readRecent(), RecentItem, resultHref(), writeRecent() (+13 more)

### Community 53 - "src/spaces.ts"
Cohesion: 0.26
Nodes (16): spacesRouter, addSpaceMember(), adminCount(), getSpaceByExternalId(), listSpaceMembers(), listSpaces(), ReadExecutor, removeSpaceMember() (+8 more)

### Community 54 - "placeholder-users.ts"
Cohesion: 0.09
Nodes (24): adminActions, editorActions, effectiveRole(), highestRole(), ResourceContext, ResourceKind, Role, roleRank (+16 more)

### Community 55 - "useIssueDetail"
Cohesion: 0.14
Nodes (4): isConflict(), useIssueDetail(), addLabel(), save()

### Community 56 - "src/env.ts"
Cohesion: 0.17
Nodes (11): deliverEmail(), getTransporter(), booleanFromEnv, commaList, Env, envSchema, isProduction(), optionalEmail (+3 more)

### Community 58 - "rank.ts"
Cohesion: 0.51
Nodes (8): BASE, generateKeyBetween(), generateNKeysBetween(), isValidRank(), nextRankForProject(), rankToValue(), rebalanceRanks(), valueToRank()

### Community 59 - "src/imports.ts"
Cohesion: 0.10
Nodes (30): importConfluence(), decryptImportSecret(), encryptImportSecret(), keyFor(), secret, cancelImportRun(), createImportRun(), deleteImportSecret() (+22 more)

### Community 60 - "src/sprints.ts"
Cohesion: 0.18
Nodes (18): isoDate, sprintsRouter, AppError, createLabel(), deleteLabel(), requireLabelAccess(), updateLabel(), addDays() (+10 more)

### Community 61 - "Project Plan — Part I: Foundations"
Cohesion: 0.12
Nodes (17): 0. How to use this document, 1. Product summary and final decisions, 2.1 Design principles, 2.2 Non-goals for v1, 2.3 Cut line (if the schedule slips, cut in this order), 2. Scope: principles, non-goals, cut line, 5.1 Identity and access, 5.2 Projects, workflow, issues (+9 more)

### Community 62 - "Project Plan — Part III: Importers — Confluence Cloud in v1, Jira Cloud post-v1 (section 7)"
Cohesion: 0.12
Nodes (16): 7.0 Goals, non-goals, principles, 7.10 Acceptance criteria, 7.1 High-level flow, 7.2 Atlassian HTTP client (`packages/importers`), 7.3.1 Jira Cloud → app (post-v1 reference), 7.3.2 Confluence Cloud → app, 7.3 Data mapping, 7.5 Users, placeholders, and merging (+8 more)

### Community 63 - "Release guide"
Cohesion: 0.12
Nodes (15): 10. Single-host Docker release, 11. Rollback, 12. Record the release, 1. Verify the branch, 2. Run the full gate, 3. Review the release scope, 4. Cut the release, 5. Watch the release workflow (+7 more)

### Community 64 - "with"
Cohesion: 0.12
Nodes (16): with, cache, cache-from, cache-to, context, fetch-depth, file, load (+8 more)

### Community 65 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution (+8 more)

### Community 66 - "search-page-client.tsx"
Cohesion: 0.18
Nodes (11): dynamic, PageProps, SearchPage(), escapeRegExp(), Highlighted(), MemberOption, ProjectOption, SearchPageClient() (+3 more)

### Community 67 - "theme-provider.tsx"
Cohesion: 0.17
Nodes (9): metadata, RootLayout(), applyTheme(), ResolvedTheme, systemTheme(), ThemeContext, ThemeContextValue, ThemePreference (+1 more)

### Community 68 - "docs/package.json"
Cohesion: 0.12
Nodes (12): devDependencies, vitepress@1.6.4, name, private, scripts, build, dev, preview (+4 more)

### Community 69 - "tasks"
Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, globalPassThroughEnv, $schema, tasks, build (+6 more)

### Community 70 - "(app)/page.tsx"
Cohesion: 0.23
Nodes (13): ActivityItem, AssignedIssue, assignedIssues(), cap(), greetingKey(), HomePage(), recentActivity(), RecentPage (+5 more)

### Community 71 - "6. Feature specifications"
Cohesion: 0.12
Nodes (16): transition(), 6.10 Search, 6.11 Notifications, 6.12 Files and attachments, 6.13 Administration, 6.14 Profile and preferences, 6.15 Non-functional requirements, 6.1 Authentication (passwordless) (+8 more)

### Community 72 - "ci.yml"
Cohesion: 0.14
Nodes (13): concurrency, cancel-in-progress, group, env, NEXT_TELEMETRY_DISABLED, TURBO_TELEMETRY_DISABLED, name, on (+5 more)

### Community 73 - "export/route.ts"
Cohesion: 0.05
Nodes (41): dynamic, GET(), parseRange(), RouteProps, dynamic, GET(), RouteProps, safeName() (+33 more)

### Community 74 - "SpaceHome"
Cohesion: 0.37
Nodes (11): SpaceHome(), childrenOf(), createPage(), dropOn(), indent(), move(), moveDown(), moveUp() (+3 more)

### Community 75 - "README.md"
Cohesion: 0.25
Nodes (8): Commands, Layout, Plan, Prerequisites, Quick start, Releases and Docker, Status, Vectorize

### Community 76 - "Architecture"
Cohesion: 0.15
Nodes (13): Architecture, Authentication and sessions, Authorization, Background jobs, Deployment, Domain model, Files, Quality gates (+5 more)

### Community 77 - "Confluence migration guide"
Cohesion: 0.15
Nodes (12): Commit, Confluence migration guide, Dry run, Mapping config, Not imported, Performance, Placeholder users, Prerequisites (+4 more)

### Community 78 - "Features"
Cohesion: 0.17
Nodes (12): Accounts and access, Explicitly not in v1, Features, Files and editor, Issue views, Notifications and email, Product, Projects and issues (+4 more)

### Community 79 - "Agent guide"
Cohesion: 0.20
Nodes (10): Agent guide, Always, Codebase graph (graphify), Commands, Conventions, graphify, Layout and dependency rules, Never (+2 more)

### Community 80 - "Codebase audit — 2026-12-03"
Cohesion: 0.17
Nodes (11): Codebase audit — 2026-12-03, Correctness and data integrity, Critical findings fixed, Database and queries, Importer, Progress, Remaining limitations, Scope (+3 more)

### Community 81 - "Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task"
Cohesion: 0.15
Nodes (13): 9.0 How to read this plan, 9.12 Estimate summary, 9.13 Coverage check (task → spec), Post-v1 — Jira Cloud importer (formerly Sprint 8), Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task, Sprint 10 — Japanese, design final, performance, hardening (weeks 17–18), Sprint 11 — Pilot, hardening, release (weeks 19–20), Sprint 1 — Foundation, auth, first project (weeks 1–2) (+5 more)

### Community 82 - "UI guide — how the interface behaves"
Cohesion: 0.18
Nodes (11): 1. Tokens are the only source of truth, 2. Layout system, 3. Component states, 4. Keyboard model, 5. English and Japanese are equal layout cases, 6. Status, type, and people — the shared visual language, 7. Do / Don't, App-level classes (+3 more)

### Community 83 - "sprint1.spec.ts"
Cohesion: 0.23
Nodes (10): beginLogin(), escapeRegExp(), LoginMail, MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, parseLoginMail() (+2 more)

### Community 84 - "env"
Cohesion: 0.17
Nodes (12): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+4 more)

### Community 85 - "Graph Report - Vectorize  (2026-12-02)"
Cohesion: 0.18
Nodes (9): Community Hubs (Navigation), Corpus Check, Graph Freshness, Graph Report - Vectorize  (2026-12-04), Import Cycles, Knowledge Gaps, Suggested Questions, Summary (+1 more)

### Community 86 - "projects-table.tsx"
Cohesion: 0.33
Nodes (4): Filter, ProjectRowData, ProjectsTable(), relativeTime()

### Community 87 - "search.integration.test.ts"
Cohesion: 0.14
Nodes (9): nextConfig, rootPackage, withNextIntl, access(), createUser(), setup(), migrationsFolder, runMigrations() (+1 more)

### Community 88 - "seed.ts"
Cohesion: 0.23
Nodes (11): loadRootEnv(), issues, projects, spaces, statuses, transitions, users, BASE (+3 more)

### Community 89 - "landing/page.tsx"
Cohesion: 0.24
Nodes (9): issues, LandingProductDemo(), onTabKeyDown(), selectTab(), TabId, tabs, dynamic, LandingPage() (+1 more)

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

### Community 94 - "Project Plan — Part X: Appendices (section 14)"
Cohesion: 0.18
Nodes (11): A.1 ADR template, A.2 ADR-001 — License: AGPL-3.0, A.3 ADR-002 — Search tokenization for English + Japanese, A.4 Suggested future ADRs, Appendix A — ADRs, Appendix B — Glossary, Appendix C — Decision log, Appendix D — Open questions and TBD (+3 more)

### Community 95 - "auth.ts"
Cohesion: 0.17
Nodes (15): Context, authRouter, codeInput, emailInput, finishLogin(), notificationPreference, notificationPreferencesInput, scheduleLoginEmail() (+7 more)

### Community 96 - "search/search.ts"
Cohesion: 0.23
Nodes (10): searchRouter, clamp(), joinConditions(), search(), SearchInput, SearchResponse, SearchResult, SearchRow (+2 more)

### Community 98 - "src/comments.ts"
Cohesion: 0.27
Nodes (15): commentsRouter, createComment(), deleteComment(), getWatchState(), listComments(), ReadExecutor, requireCommentAccess(), unwatchIssue() (+7 more)

### Community 99 - "caddy"
Cohesion: 0.20
Nodes (10): depends_on, environment, image, ports, restart, volumes, web, DOMAIN (+2 more)

### Community 100 - "storageToDoc"
Cohesion: 0.33
Nodes (6): Post-v1 (not in v1 calendar), Quick links, Roadmap (checklist) — remaining work (v1), Sprint 10 — Japanese, design final, performance, hardening (weeks 17–18), Sprint 11 — Pilot, hardening, release (weeks 19–20), Sprint 7 — Gantt + importer foundation (incl. shared ADF converter) (weeks 13–14)

### Community 101 - "Project Plan — Part V-a: Phase-by-Phase Roadmap"
Cohesion: 0.18
Nodes (11): Gate rules, Milestones, Overview, Phase 0 — Setup and foundations (Week 0), Phase 1 — Core platform and auth (Sprint 1, W1–W2), Phase 2 — Issue tracking (Sprints 2–3, W3–W6), Phase 3 — Knowledge and collaboration (Sprints 4–5, W7–W10), Phase 4 — Discovery and migration prep (Sprints 6–7, W11–W14) (+3 more)

### Community 102 - "15. AI-assisted development and tooling"
Cohesion: 0.20
Nodes (10): 15.10 In-product AI (not in v1), 15.1 Principles, 15.2 Knowledge graph of the codebase: graphify, 15.5 `AGENTS.md` outline (repo root), 15.6 New Week 0 / Day 1 tasks, 15.7 Added definition of done (applies to every PR), 15.8 Open source and AI policy (for CONTRIBUTING.md), 15.9 New risks (add to section 12) (+2 more)

### Community 103 - "sprint5.spec.ts"
Cohesion: 0.22
Nodes (8): MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, signIn(), waitForLoginMail(), @axe-core/playwright@4.14.1, @axe-core/playwright

### Community 104 - "admin-users.tsx"
Cohesion: 0.36
Nodes (5): AdminUser, AdminUsers(), PlaceholderRow(), AdminUsersPage(), dynamic

### Community 105 - "import-runs.tsx"
Cohesion: 0.25
Nodes (8): badgeClass(), csvCell(), ImportRun, ImportRuns(), downloadReport(), RunStats, AdminImportsPage(), dynamic

### Community 106 - "Sprint 1 — demo, retro, and security review"
Cohesion: 0.25
Nodes (7): Demo script (working software), Follow-ups, Retro, Security review (Sprint 1 scope), Sprint 1 — demo, retro, and security review, Test evidence, What shipped

### Community 107 - "scheduler"
Cohesion: 0.22
Nodes (8): name, command, env_file, image, restart, volumes, services, scheduler

### Community 108 - "volumes"
Cohesion: 0.22
Nodes (9): name, name, name, name, volumes, caddy_config, caddy_data, files (+1 more)

### Community 109 - "web"
Cohesion: 0.22
Nodes (9): migrate, condition, depends_on, web, depends_on, env_file, image, restart (+1 more)

### Community 110 - "Project Plan — Part VII: Open Source Setup (section 11)"
Cohesion: 0.22
Nodes (9): 11.1 License, 11.2 Community files (final in S11-07), 11.3 Repository structure for contributors, 11.4 CI and distribution (S11-04), 11.5 Release process (S11-05), 11.6 Announcement and docs (S11-09), 11.7 Governance, 11.8 Contributor workflow with AI tools (+1 more)

### Community 111 - "jobs"
Cohesion: 0.22
Nodes (9): GITHUB_TOKEN, jobs, secret-scan, verify, runs-on, steps, env, runs-on (+1 more)

### Community 112 - "Confluence 移行ガイド（日本語）"
Cohesion: 0.18
Nodes (10): Confluence 移行ガイド（日本語）, インポート後の確認, コミット, ドライラン, プレースホルダーユーザー, マッピング設定, 中断と再開, 再実行 (+2 more)

### Community 113 - "confluence/page.tsx"
Cohesion: 0.39
Nodes (6): MappingBuilder(), copy(), download(), validate(), ConfluenceMappingPage(), dynamic

### Community 114 - "space-home.tsx"
Cohesion: 0.32
Nodes (6): DeletedRow, PageRow, BLANK_PAGE_TEMPLATE, PAGE_TEMPLATES, PageTemplate, PageTemplateId

### Community 115 - "migrate"
Cohesion: 0.25
Nodes (8): postgres, command, depends_on, env_file, image, restart, condition, migrate

### Community 116 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, environment, image, restart, volumes, postgres

### Community 117 - "Known limitations"
Cohesion: 0.29
Nodes (7): Confluence importer, Docker deployment, Known limitations, Operations / security follow-ups, Product / v1 scope, Storage / files, Vercel deployment

### Community 118 - "Project Plan — Part VI: Ways of Working and Quality (section 10)"
Cohesion: 0.25
Nodes (8): 10.1 Sprint cadence (2 weeks), 10.2 Task lifecycle and definition of ready, 10.3 Branches, commits, reviews, 10.5 Definition of done, 10.6 Security baseline (checklist for every sprint end), 10.7 Pilot and release, 10.8 Velocity, estimates, and scope control, Project Plan — Part VI: Ways of Working and Quality (section 10)

### Community 119 - "M2 hardening slice"
Cohesion: 0.25
Nodes (7): Closed in this slice, Fourth hardening slice — drag, live updates, large seed, M2 hardening slice, Second hardening slice — table view, Still open from S2/S3, Third hardening slice — table polish and trash purge, Verification

### Community 120 - "Sprint 2 — demo, retro, and security review"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 2 scope), Sprint 2 — demo, retro, and security review, Test evidence, What shipped

### Community 121 - "Sprint 3 — board, backlog, sprints, ranks"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 3 scope), Sprint 3 — board, backlog, sprints, ranks, Test evidence, What shipped

### Community 122 - "docker"
Cohesion: 0.25
Nodes (8): needs, runs-on, strategy, timeout-minutes, docker, target, fail-fast, matrix

### Community 123 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 124 - "tokenize.ts"
Cohesion: 0.32
Nodes (9): cjkRuns(), isCjkCharacter(), normalizeForSearch(), TextRun, buildSearchQuery(), quoteLexeme(), SearchQuery, SearchRun (+1 more)

### Community 125 - "WorkflowEditor"
Cohesion: 1.00
Nodes (3): WorkflowEditor(), reload(), run()

### Community 126 - "executeConfluenceImport"
Cohesion: 0.16
Nodes (7): ConfluenceSource, executeConfluenceImport(), orderComments(), visit(), rewriteAttachmentReferences(), sourceUpdatedAt(), spaceKeyFor()

### Community 127 - "layoutGantt"
Cohesion: 0.22
Nodes (9): `/p/[key]/timeline` — Timeline/Gantt, 6.6 Views, 8a.9 Timeline (`/p/[key]/timeline`), Sprint 7 — Timeline/Gantt + importer foundation (weeks 13–14), isMilestone(), layoutGantt(), pushIssue(), layout() (+1 more)

### Community 128 - "Project Plan — Part XII: Post-v1 and v2 plan"
Cohesion: 0.29
Nodes (7): 16.0 Status and principles, 16.1 v1.1 candidates, 16.2 v2 epic — Jira Cloud importer, 16.3 v2 themes after Jira, 16.4 Non-goals, 16.5 Decision log, Project Plan — Part XII: Post-v1 and v2 plan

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

### Community 133 - "Sprint 5 — spaces, pages, and the wiki half (closed)"
Cohesion: 0.33
Nodes (5): Design review notes, Follow-ups (still out of scope), Security notes, Shipped, Sprint 5 — spaces, pages, and the wiki half (closed)

### Community 134 - "verify/page.tsx"
Cohesion: 0.33
Nodes (5): dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm()

### Community 135 - "tokens.ts"
Cohesion: 0.24
Nodes (14): peekLoginToken(), requestLogin(), constantTimeEqual(), generateLoginCode(), generateLoginToken(), hashLoginCode(), hashToken(), LOGIN_CODE_DIGITS (+6 more)

### Community 136 - "steps"
Cohesion: 0.40
Nodes (6): steps, steps, if, run, uses, steps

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

### Community 145 - "worker/src/notifications.ts"
Cohesion: 0.18
Nodes (3): markEmailed(), PendingNotification, sendCoalescedNotificationsOnce()

### Community 146 - "Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)"
Cohesion: 0.40
Nodes (5): 13.1 Week 0 — tooling and agent tasks (T0), 13.2 Week 0 — operational and product tasks (W0), 13.3 Day 1 (Monday of Sprint 1), 13.4 Done-before-Sprint-1 checklist (single view), Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)

### Community 147 - "Project Plan — complete document set"
Cohesion: 0.40
Nodes (5): Design artifacts, Product in one sentence, Project Plan — complete document set, Reading order, Rules that apply across all parts

### Community 148 - "@playwright/test"
Cohesion: 0.40
Nodes (3): @playwright/test@1.65.2, hasExternalServer, @playwright/test

### Community 150 - "@dnd-kit/core"
Cohesion: 0.33
Nodes (4): @dnd-kit/core@6.3.1, nodemailer@10.6.3, nodemailer, @dnd-kit/core

### Community 151 - "settings"
Cohesion: 0.50
Nodes (4): request(), settings(), verifyCode(), verifyToken()

### Community 152 - "environment"
Cohesion: 0.67
Nodes (4): STORAGE_DRIVER, STORAGE_LOCAL_PATH, environment, environment

### Community 153 - "Project Plan — Part VIII: Risks (section 12)"
Cohesion: 0.50
Nodes (4): 12.1 Risk register, 12.2 Escalation rules, 12.3 Residual risks accepted for v1, Project Plan — Part VIII: Risks (section 12)

### Community 180 - "tokenizeForSearch"
Cohesion: 0.43
Nodes (6): ReindexInput, reindexIssues(), reindexPages(), ReindexResult, reindexSearch(), tokenizeForSearch()

### Community 186 - "Sprint 9 — Confluence Cloud importer (closed)"
Cohesion: 0.29
Nodes (6): Demo, Follow-ups, Retros, Security review, Shipped, Sprint 9 — Confluence Cloud importer (closed)

### Community 187 - "ui/page.tsx"
Cohesion: 0.33
Nodes (5): accentTokens, DesignSystemPage(), neutralTokens, semanticTokens, typeRows

### Community 188 - "Sprint 6 — search, palette, preferences, and screenshot tooling (closed)"
Cohesion: 0.33
Nodes (5): Decisions, Evidence, Follow-ups, Shipped, Sprint 6 — search, palette, preferences, and screenshot tooling (closed)

### Community 189 - "avatar.tsx"
Cohesion: 0.47
Nodes (5): Avatar, AVATAR_HUES, AvatarProps, hashHue(), initials()

### Community 190 - "BacklogPage"
Cohesion: 0.60
Nodes (5): BacklogPage(), moveIssue(), reload(), run(), TypeIcon()

### Community 191 - "Confluence: what is not imported"
Cohesion: 0.40
Nodes (4): Confluence: what is not imported, Not imported, Related, What happens to unsupported content

### Community 196 - "trash/page.tsx"
Cohesion: 0.32
Nodes (5): dynamic, PageProps, ProjectTrashPage(), TrashPage(), listDeletedIssues()

### Community 197 - "3. Architecture and repository layout"
Cohesion: 0.33
Nodes (6): 3.1 Process topology, 3.2 Technology choices, 3.3 Repository layout, 3.4 Routes (Next.js App Router), 3.5 tRPC routers, 3. Architecture and repository layout

### Community 198 - "src/files.ts"
Cohesion: 0.50
Nodes (4): listStoredKeys(), walk(), purgeOrphanFiles(), attachments

### Community 199 - "Pages and features to display"
Cohesion: 0.40
Nodes (5): APIs that support pages, Demo sequence, Page map, Pages and features to display, Screenshot set

### Community 200 - "4. Conventions and configuration"
Cohesion: 0.40
Nodes (5): 4.1 Coding conventions, 4.2 Environment variables, 4.3 Docker and local development, 4.4 CLI (`apps/worker`), 4. Conventions and configuration

## Knowledge Gaps
- **41 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Communities (194 total, 37 thin omitted)` connect `Communities (194 total, 37 thin omitted)` to `Graph Report - Vectorize  (2026-12-02)`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `AppError` (e.g. with `Conventions` and `Rules of the codebase`) actually correct?**
  _`AppError` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `core/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10917874396135266 - nodes in this community are weakly interconnected._
- **Why does `Graph Report - Vectorize  (2026-12-04)` connect `Graph Report - Vectorize  (2026-12-02)` to `Communities (194 total, 37 thin omitted)`, `getDb`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `can()` (e.g. with `Request flow` and `3.5 tRPC routers`) actually correct?**
  _`can()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Should `Communities (194 total, 37 thin omitted)` be split into smaller, more focused modules?**
  _Cohesion score 0.012658227848101266 - nodes in this community are weakly interconnected._
- **Why does `AppError` connect `src/sprints.ts` to `core/src/index.ts`, `service.ts`, `db/src/index.ts`, `src/issues.ts`, `src/pages.ts`, `_app.ts`, `sql.ts`, `can`, `core/src/notifications.ts`, `getDb`, `src/spaces.ts`, `placeholder-users.ts`, `rank.ts`, `Agent guide`, `Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task`, `Graph Report - Vectorize  (2026-12-02)`, `Contributing to Vectorize`, `auth.ts`, `src/comments.ts`, `Project Plan — Part V-a: Phase-by-Phase Roadmap`, `Sprint 1 — demo, retro, and security review`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._