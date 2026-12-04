# Graph Report - Vectorize  (2026-12-04)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 3151 nodes · 7169 edges · 197 communities (158 shown, 39 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 169 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `673dac15`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- core/src/index.ts
- Communities (194 total, 37 thin omitted)
- sprint1.integration.test.ts
- core/src/notifications.ts
- src/issues.ts
- src/pages.ts
- ref_react
- timeline-page.tsx
- _app.ts
- db/src/schema.ts
- src/comments.ts
- editor/package.json
- ui/package.json
- with
- sql.ts
- editor/src/index.ts
- P1 — credible Jira replacement
- db/package.json
- profile/page.tsx
- core/package.json
- worker/package.json
- utils.ts
- ConfluenceClient
- page-editor.tsx
- importers/src/index.ts
- importers/package.json
- IssueListPage
- can
- tokenize.ts
- admin.ts
- biome.json
- Page details
- new-project-dialog.tsx
- worker/src/index.ts
- getDb
- Project Plan — Part IV-a: UI Layouts for the Main Pages
- ui/page.tsx
- postgres
- Project Plan — Part IV: Design System (section 8)
- scripts
- ui/src/index.ts
- web/package.json
- issue-list-page.tsx
- app-shell.tsx
- package.json
- timeline-page.tsx
- sprint1.integration.test.ts
- adf.ts
- config/package.json
- storage.ts
- storage/package.json
- dependencies
- totp.ts
- AppError
- assertCan
- 6. Feature specifications
- gantt.ts
- search/search.ts
- newId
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
- storageToDoc
- ci.yml
- export/route.ts
- SpaceHome
- README.md
- Architecture
- Confluence migration guide
- Features
- Sprint 2 — demo, retro, and security review
- Codebase audit — 2026-12-03
- Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task
- UI guide — how the interface behaves
- sprint1.spec.ts
- env
- screenshots.ts
- verify/page.tsx
- db/src/index.ts
- routers/imports.ts
- landing/page.tsx
- compilerOptions
- Contributing to Vectorize
- Docker deployment
- Vercel deployment
- Project Plan — Part X: Appendices (section 14)
- Graph Report - Vectorize  (2026-12-04)
- next
- FixtureConfluenceSource
- Agent guide
- caddy
- Sprint 6 — search, palette, preferences, and screenshot tooling (closed)
- Project Plan — Part V-a: Phase-by-Phase Roadmap
- 15. AI-assisted development and tooling
- sprint5.spec.ts
- rank.ts
- Feature roadmap — Jira and Confluence gaps
- server/db.ts
- scheduler
- volumes
- web
- Project Plan — Part VII: Open Source Setup (section 11)
- jobs
- Confluence 移行ガイド（日本語）
- import-runs.tsx
- context.ts
- migrate
- postgres
- Known limitations
- Project Plan — Part VI: Ways of Working and Quality (section 10)
- M2 hardening slice
- Environment variables
- Sprint 3 — board, backlog, sprints, ranks
- docker
- postgres
- @playwright/test
- WorkflowEditor
- confluence-import.ts
- ref_vitest
- Project Plan — Part XII: Post-v1 and v2 plan
- e2e
- tsconfig.base.json
- ui/tsconfig.json
- worker/tsconfig.json
- Sprint 5 — spaces, pages, and the wiki half (closed)
- release.mjs
- sw.js
- steps
- core/tsconfig.json
- db/tsconfig.json
- editor/tsconfig.json
- importers/tsconfig.json
- storage/tsconfig.json
- scripts
- healthcheck
- Contributing
- users/page.tsx
- Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)
- Project Plan — complete document set
- layoutGantt
- @dnd-kit/core
- dependencies
- environment
- Project Plan — Part VIII: Risks (section 12)
- backup.sh
- docs/index.md
- pnpm-workspace.yaml
- web/AGENTS.md
- confluence/page.tsx
- @app/editor@workspace:*
- @dnd-kit/sortable
- @dnd-kit/utilities
- dotenv@18.0.10
- file-type
- parseUtcDay
- postgres@4.2.0
- Sprint 1 — demo, retro, and security review
- @app/config@workspace:*
- lucide-react@1.86.0
- @tiptap/html@3.35.1
- @tiptap/react
- react@19.3.1
- CLAUDE.md
- .claude/skills/design-system-review/SKILL.md
- .claude/skills/importer-fixture/SKILL.md
- .claude/skills/importer-idempotency/SKILL.md
- .opencode/skills/design-system-review/SKILL.md
- .opencode/skills/importer-fixture/SKILL.md
- .opencode/skills/importer-idempotency/SKILL.md
- tokenizeForSearch
- react-dom@19.3.1
- Sprint 9 — Confluence Cloud importer (closed)
- @tiptap/core@3.35.1
- zod@4.6.7
- exports
- Avatar
- Confluence: what is not imported
- LocalStorage
- BarControls
- TrashPage
- scripts

## God Nodes (most connected - your core abstractions)
1. `Communities (191 total, 37 thin omitted)` - 155 edges
2. `AppError` - 140 edges
3. `newId()` - 67 edges
4. `next` - 64 edges
5. `can()` - 60 edges
6. `getDb()` - 54 edges
7. `getSessionAuth()` - 53 edges
8. `executeConfluenceImport()` - 46 edges
9. `next-intl` - 46 edges
10. `cn()` - 37 edges

## Surprising Connections (you probably didn't know these)
- `Conventions` --references--> `AppError`  [INFERRED]
  AGENTS.md → packages/core/src/errors.ts
- `Rules of the codebase` --references--> `AppError`  [INFERRED]
  CONTRIBUTING.md → packages/core/src/errors.ts
- `7.3.2 Confluence Cloud → app` --references--> `generateKeyBetween()`  [INFERRED]
  docs/plan/07-importers.md → packages/core/src/rank.ts
- `Sprint 3 — Board, backlog, sprints, ranks (weeks 5–6)` --references--> `generateKeyBetween()`  [INFERRED]
  docs/plan/09-roadmap.md → packages/core/src/rank.ts
- `6.9 Comments` --references--> `validateDoc()`  [INFERRED]
  docs/plan/06-feature-specifications.md → packages/editor/src/validate.ts

## Import Cycles
- None detected.

## Communities (197 total, 39 thin omitted)

### Community 0 - "core/src/index.ts"
Cohesion: 0.10
Nodes (35): LoginAttempt, SessionSummary, LOGIN_TOKEN_BYTES, SESSION_TOKEN_BYTES, DEFAULT_PREFERENCES, defaultNotificationPreferences(), disabledInAppNotificationTypes(), EmailMode (+27 more)

### Community 1 - "Communities (194 total, 37 thin omitted)"
Cohesion: 0.01
Nodes (155): Communities (191 total, 37 thin omitted), Community 0 - "core/src/index.ts", Community 100 - "Sprint 6 — search, palette, preferences, and screenshot tooling (closed)", Community 101 - "Project Plan — Part V-a: Phase-by-Phase Roadmap", Community 102 - "15. AI-assisted development and tooling", Community 103 - "sprint5.spec.ts", Community 104 - "rank.ts", Community 105 - "Feature roadmap — Jira and Confluence gaps" (+147 more)

### Community 2 - "sprint1.integration.test.ts"
Cohesion: 0.10
Nodes (44): Context, authRouter, codeInput, emailInput, finishLogin(), notificationPreference, notificationPreferencesInput, scheduleLoginEmail() (+36 more)

### Community 3 - "core/src/notifications.ts"
Cohesion: 0.15
Nodes (21): notificationsRouter, getNotificationPreferences(), listNotifications(), markAllNotificationsRead(), markNotificationRead(), notificationAccessCondition(), unreadNotificationCount(), createDatabase() (+13 more)

### Community 4 - "src/issues.ts"
Cohesion: 0.08
Nodes (46): createInput, estimateValue, isoDate, issuePriority, issuesRouter, issueType, nullableId, serializeDetail() (+38 more)

### Community 5 - "src/pages.ts"
Cohesion: 0.10
Nodes (63): body, pagesRouter, spacesRouter, listPageAttachments(), assertCan(), syncEntityLinks(), ensurePageWatcher(), isWatchingPage() (+55 more)

### Community 6 - "ref_react"
Cohesion: 0.10
Nodes (24): AdminUser, InviteForm(), Member, Role, StatusCategory, WorkflowStatus, WorkflowTransition, DeletedIssue (+16 more)

### Community 7 - "timeline-page.tsx"
Cohesion: 0.08
Nodes (24): Crumb(), DeletedIssue, DeletedIssueView(), IssueDocument(), IssueFullPage(), IssueDetailPanel(), RichContent(), RichEditor() (+16 more)

### Community 8 - "_app.ts"
Cohesion: 0.07
Nodes (25): requireProjectAccess(), requireProjectView(), AppRouter, attachmentsRouter, filtersRouter, createProjectInput, projectsRouter, searchRouter (+17 more)

### Community 9 - "db/src/schema.ts"
Cohesion: 0.04
Nodes (47): ImportOutcome, ImportProgressEvent, ImportSource, ImportStatus, bytea, citext, comments, entityLinks (+39 more)

### Community 10 - "src/comments.ts"
Cohesion: 0.22
Nodes (16): commentsRouter, createComment(), deleteComment(), getWatchState(), listComments(), ReadExecutor, requireCommentAccess(), unwatchIssue() (+8 more)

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
Cohesion: 0.19
Nodes (18): IssueQuery, QueryField, QueryOperator, QueryTerm, buildIssueFilter(), dateCondition(), fieldCondition(), invalidQuery() (+10 more)

### Community 15 - "editor/src/index.ts"
Cohesion: 0.10
Nodes (26): Editor extension review, 6.7 Rich text editor (issues, comments, pages), 7.4 Content conversion, 10.4 Testing strategy, 15.3 Recommended developer tools, 15.4 AI skills, subagents, hooks and MCP servers, Editor extension review, AdfNode (+18 more)

### Community 16 - "P1 — credible Jira replacement"
Cohesion: 0.05
Nodes (39): 1. What “Jira standard” means here, 2. Current baseline, 3. Capability matrix, 4.0 Priority summary, 4.10 Query language parity, 4.11 Automation, 4.12 Groups, roles, and issue security, 4.13 Public REST API and webhooks (+31 more)

### Community 17 - "db/package.json"
Cohesion: 0.07
Nodes (37): dependencies, @app/config@workspace:*, drizzle-orm@0.45.4, postgres@4.2.0, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11 (+29 more)

### Community 18 - "profile/page.tsx"
Cohesion: 0.12
Nodes (18): ProjectsPage(), LocaleSelector(), NotificationPreferences(), dynamic, ProfileSettingsPage(), SessionList(), TwoFactorSettings(), disable() (+10 more)

### Community 19 - "core/package.json"
Cohesion: 0.17
Nodes (15): devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, testcontainers, @testcontainers/postgresql (+7 more)

### Community 20 - "worker/package.json"
Cohesion: 0.08
Nodes (34): dependencies, @app/config@workspace:*, @app/core@workspace:*, @app/db@workspace:*, @app/importers@workspace:*, @app/storage@workspace:*, drizzle-orm@0.45.4, nodemailer@10.6.3 (+26 more)

### Community 21 - "utils.ts"
Cohesion: 0.18
Nodes (16): RFC-6238, beginLogin(), decodeBase32(), escapeRegExp(), hasMailFor(), LoginMail, MailpitAddress, MailpitDetail (+8 more)

### Community 22 - "ConfluenceClient"
Cohesion: 0.13
Nodes (12): AtlassianClient, AtlassianError, ConfluencePage, FetchLike, mapWithConcurrency(), parseRetryAfter(), retryable(), makeClient() (+4 more)

### Community 23 - "page-editor.tsx"
Cohesion: 0.08
Nodes (16): AncestorRow, AttachmentRow, authorName(), BacklinkRow, collectHeadings(), visit(), CommentRow, Heading (+8 more)

### Community 24 - "importers/src/index.ts"
Cohesion: 0.13
Nodes (20): AtlassianClientOptions, attachmentSchema, commentSchema, ConfluenceAttachment, ConfluenceComment, ConfluenceDiscovery, ConfluencePageItem, ConfluenceSpace (+12 more)

### Community 25 - "importers/package.json"
Cohesion: 0.09
Nodes (30): dependencies, @app/core@workspace:*, @app/db@workspace:*, @app/editor@workspace:*, @app/storage@workspace:*, zod@4.6.7, devDependencies, testcontainers@12.2.2 (+22 more)

### Community 26 - "IssueListPage"
Cohesion: 0.08
Nodes (31): formatDate(), formatDay(), isOverdue(), IssueListPage(), inlineStatus(), inlineUpdate(), removeTerm(), renderRow() (+23 more)

### Community 27 - "can"
Cohesion: 0.14
Nodes (40): BrowseIssuePage(), dynamic, PageProps, dynamic, PageProps, ProjectBacklogPage(), dynamic, PageProps (+32 more)

### Community 28 - "tokenize.ts"
Cohesion: 0.25
Nodes (11): fast-check@^4.11.0, cjkRuns(), isCjkCharacter(), normalizeForSearch(), TextRun, buildSearchQuery(), quoteLexeme(), SearchQuery (+3 more)

### Community 29 - "admin.ts"
Cohesion: 0.21
Nodes (10): deliverEmail(), getTransporter(), adminRouter, escapeHtml(), inviteEmail(), requireAdmin(), send(), OutgoingEmail (+2 more)

### Community 30 - "biome.json"
Cohesion: 0.08
Nodes (25): css, parser, files, includes, formatter, enabled, indentStyle, indentWidth (+17 more)

### Community 31 - "Page details"
Cohesion: 0.07
Nodes (27): `/admin/imports`, `/admin/imports/confluence`, `/admin/users`, APIs that support pages, Demo sequence, `/dev/ui`, `/` Home, `/landing` (+19 more)

### Community 32 - "new-project-dialog.tsx"
Cohesion: 0.10
Nodes (26): CreateProjectForm(), onNameChange(), NewProjectDialog(), WorkflowId, Access, NewSpaceDialog(), defaultRoleForAccess(), normalizeProjectKey() (+18 more)

### Community 33 - "worker/src/index.ts"
Cohesion: 0.06
Nodes (42): listStoredKeys(), walk(), purgeOrphanFiles(), COMMANDS, ConfluenceCliConfig, createAdmin(), databaseUrl(), importConfluence() (+34 more)

### Community 34 - "getDb"
Cohesion: 0.17
Nodes (12): dynamic, PageProps, SpacePage(), dynamic, PageProps, SpacePageView(), dynamic, PageProps (+4 more)

### Community 35 - "Project Plan — Part IV-a: UI Layouts for the Main Pages"
Cohesion: 0.09
Nodes (22): 8a.10 Issue detail, 8a.11 Spaces and page view, 8a.12 Search and command palette, 8a.13 Notifications, 8a.14 Project settings, 8a.15 Admin, 8a.16 Profile and preferences, 8a.17 Shared overlays (+14 more)

### Community 36 - "ui/page.tsx"
Cohesion: 0.33
Nodes (5): accentTokens, DesignSystemPage(), neutralTokens, semanticTokens, typeRows

### Community 37 - "postgres"
Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 38 - "Project Plan — Part IV: Design System (section 8)"
Cohesion: 0.10
Nodes (21): 8.10 Implementation and theming, 8.11 Acceptance criteria, 8.1 Intent, 8.2.1 Color — neutral ramp, 8.2.2 Color — accent ramp, 8.2.3 Semantic colors, 8.2.4 Spacing, radius, elevation, z-index, 8.2.5 Fixed dimensions (+13 more)

### Community 39 - "scripts"
Cohesion: 0.09
Nodes (22): scripts, app:url, boundaries, build, db:generate, db:migrate, db:seed, db:seed:large (+14 more)

### Community 40 - "ui/src/index.ts"
Cohesion: 0.12
Nodes (46): CommandPalette(), go(), openResult(), PaletteSearchResult, readRecent(), RecentItem, resultHref(), writeRecent() (+38 more)

### Community 41 - "web/package.json"
Cohesion: 0.14
Nodes (19): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/react@19.3.3, @types/react-dom@19.3.0, typescript@5.9.3 (+11 more)

### Community 42 - "issue-list-page.tsx"
Cohesion: 0.12
Nodes (25): Destination, BoardCard(), BoardColumn(), BoardPage(), move(), onDragEnd(), reload(), formatDay() (+17 more)

### Community 43 - "app-shell.tsx"
Cohesion: 0.14
Nodes (19): AppShell(), NavItem(), primaryNav, useMediaQuery(), PaletteProject, NotificationBell(), useTheme(), ThemeToggle() (+11 more)

### Community 44 - "package.json"
Cohesion: 0.10
Nodes (24): description, devDependencies, @axe-core/playwright@4.14.1, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, @playwright/test@1.65.2, postgres@4.2.0, turbo@2.11.13 (+16 more)

### Community 45 - "timeline-page.tsx"
Cohesion: 0.11
Nodes (19): addDays(), arrowGeometry(), diffDays(), DragMode, DragState, GanttRowLabel(), nextMonth(), nextQuarter() (+11 more)

### Community 46 - "sprint1.integration.test.ts"
Cohesion: 0.12
Nodes (20): category, rules, workflowsRouter, AuthSettings, baseSettings, createUser(), insertTestIssue(), makeIssue() (+12 more)

### Community 47 - "adf.ts"
Cohesion: 0.15
Nodes (23): Imports, Deliberately deferred to Sprint 9, Evidence, Security notes, Shipped, Sprint 7 — timeline and importer foundation (closed), AdfMark, adfPlainText() (+15 more)

### Community 48 - "config/package.json"
Cohesion: 0.13
Nodes (18): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 49 - "storage.ts"
Cohesion: 0.35
Nodes (18): addMark(), blockNode(), blockNodes(), elementChildren(), findDescendant(), imageBlock(), inlineNodes(), isElement() (+10 more)

### Community 50 - "storage/package.json"
Cohesion: 0.13
Nodes (18): dependencies, uuidv7@1.2.1, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, @types/node (+10 more)

### Community 51 - "dependencies"
Cohesion: 0.11
Nodes (18): dependencies, @app/core@workspace:*, @app/db@workspace:*, @app/storage@workspace:*, @app/ui@workspace:*, isomorphic-dompurify@4.9.0, next@16.4.6, next-intl@4.16.2 (+10 more)

### Community 52 - "totp.ts"
Cohesion: 0.19
Nodes (19): beginTotpSetup(), decodeBase32(), disableTotp(), enableTotp(), encodeBase32(), generateTotpSecret(), isTotpEnabled(), matchedTotpStep() (+11 more)

### Community 53 - "AppError"
Cohesion: 0.20
Nodes (16): Error and transaction conventions, AppError, assertNoParentCycle(), createIssue(), ensureAssignee(), ensureLabels(), ensureParent(), ensureSprint() (+8 more)

### Community 54 - "assertCan"
Cohesion: 0.12
Nodes (17): Action, adminActions, editorActions, effectiveRole(), highestRole(), ResourceContext, ResourceKind, Role (+9 more)

### Community 55 - "6. Feature specifications"
Cohesion: 0.12
Nodes (16): transition(), 6.10 Search, 6.11 Notifications, 6.12 Files and attachments, 6.13 Administration, 6.14 Profile and preferences, 6.15 Non-functional requirements, 6.1 Authentication (passwordless) (+8 more)

### Community 56 - "gantt.ts"
Cohesion: 0.12
Nodes (18): EPOCH, GANTT_PX_PER_DAY, GanttArrow, GanttIssue, GanttIssueRow, GanttLabelRow, GanttLayout, GanttLayoutOptions (+10 more)

### Community 58 - "search/search.ts"
Cohesion: 0.27
Nodes (9): clamp(), joinConditions(), search(), SearchInput, SearchResponse, SearchResult, SearchRow, SearchType (+1 more)

### Community 59 - "newId"
Cohesion: 0.15
Nodes (17): newId(), createUser(), recordImportItem(), addMember(), createUser(), setup(), setupSpace(), recordPageVersion() (+9 more)

### Community 60 - "src/sprints.ts"
Cohesion: 0.29
Nodes (13): isoDate, sprintsRouter, addDays(), assertSprintDates(), completeSprint(), createSprint(), deleteSprint(), getActiveSprint() (+5 more)

### Community 61 - "Project Plan — Part I: Foundations"
Cohesion: 0.07
Nodes (28): 0. How to use this document, 1. Product summary and final decisions, 2.1 Design principles, 2.2 Non-goals for v1, 2.3 Cut line (if the schedule slips, cut in this order), 2. Scope: principles, non-goals, cut line, 3.1 Process topology, 3.2 Technology choices (+20 more)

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
Cohesion: 0.24
Nodes (8): escapeRegExp(), Highlighted(), MemberOption, ProjectOption, SearchPageClient(), SearchResult, SpaceOption, TypeIcon()

### Community 67 - "theme-provider.tsx"
Cohesion: 0.15
Nodes (11): metadata, RootLayout(), viewport, ServiceWorkerRegister(), applyTheme(), ResolvedTheme, systemTheme(), ThemeContext (+3 more)

### Community 68 - "docs/package.json"
Cohesion: 0.12
Nodes (12): devDependencies, vitepress@1.6.4, name, private, scripts, build, dev, preview (+4 more)

### Community 69 - "tasks"
Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, globalPassThroughEnv, $schema, tasks, build (+6 more)

### Community 70 - "(app)/page.tsx"
Cohesion: 0.21
Nodes (13): ActivityItem, AssignedIssue, assignedIssues(), cap(), greetingKey(), HomePage(), recentActivity(), RecentPage (+5 more)

### Community 71 - "storageToDoc"
Cohesion: 0.22
Nodes (9): Imports and administration, Sprint 9 — Confluence Cloud importer (weeks 15–16), storageToDoc(), Post-v1 (not in v1 calendar), Quick links, Roadmap (checklist) — remaining work (v1), Sprint 10 — Japanese, design final, performance, hardening (weeks 17–18), Sprint 11 — Pilot, hardening, release (weeks 19–20) (+1 more)

### Community 72 - "ci.yml"
Cohesion: 0.14
Nodes (13): concurrency, cancel-in-progress, group, env, NEXT_TELEMETRY_DISABLED, TURBO_TELEMETRY_DISABLED, name, on (+5 more)

### Community 73 - "export/route.ts"
Cohesion: 0.14
Nodes (17): dynamic, GET(), parseRange(), RouteProps, dynamic, GET(), RouteProps, safeName() (+9 more)

### Community 74 - "SpaceHome"
Cohesion: 0.20
Nodes (17): DeletedRow, PageRow, SpaceHome(), childrenOf(), createPage(), dropOn(), indent(), move() (+9 more)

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

### Community 79 - "Sprint 2 — demo, retro, and security review"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 2 scope), Sprint 2 — demo, retro, and security review, Test evidence, What shipped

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

### Community 85 - "screenshots.ts"
Cohesion: 0.19
Nodes (13): blocked, data, raw, applyTheme(), capture(), isUp(), MailpitMessage, main() (+5 more)

### Community 86 - "verify/page.tsx"
Cohesion: 0.33
Nodes (5): dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm()

### Community 87 - "db/src/index.ts"
Cohesion: 0.11
Nodes (24): createAttachment(), CreateAttachmentInput, getAttachmentByExternalId(), softDeleteAttachment(), targetTypes, AppErrorCode, AppErrorOptions, statusByCode (+16 more)

### Community 88 - "routers/imports.ts"
Cohesion: 0.43
Nodes (7): importsRouter, requireAdmin(), cancelImportRun(), getImportRun(), listImportItems(), listImportRuns(), checkCancelled()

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
Cohesion: 0.17
Nodes (10): Deploy recipe, Environment currently set, Known Vercel limitations, Needs verification/action from the owner, Vercel deployment, What is deployed, Follow-ups (moved out of the sprint), Security notes (+2 more)

### Community 94 - "Project Plan — Part X: Appendices (section 14)"
Cohesion: 0.18
Nodes (11): A.1 ADR template, A.2 ADR-001 — License: AGPL-3.0, A.3 ADR-002 — Search tokenization for English + Japanese, A.4 Suggested future ADRs, Appendix A — ADRs, Appendix B — Glossary, Appendix C — Decision log, Appendix D — Open questions and TBD (+3 more)

### Community 95 - "Graph Report - Vectorize  (2026-12-04)"
Cohesion: 0.20
Nodes (8): Community Hubs (Navigation), Corpus Check, Graph Freshness, Graph Report - Vectorize  (2026-12-04), Import Cycles, Knowledge Gaps, Summary, Surprising Connections (you probably didn't know these)

### Community 96 - "next"
Cohesion: 0.13
Nodes (12): dynamic, GET(), dynamic, Filter, ProjectRowData, ProjectsTable(), relativeTime(), dynamic (+4 more)

### Community 98 - "Agent guide"
Cohesion: 0.20
Nodes (10): Agent guide, Always, Codebase graph (graphify), Commands, Conventions, graphify, Layout and dependency rules, Never (+2 more)

### Community 99 - "caddy"
Cohesion: 0.20
Nodes (10): depends_on, environment, image, ports, restart, volumes, web, DOMAIN (+2 more)

### Community 100 - "Sprint 6 — search, palette, preferences, and screenshot tooling (closed)"
Cohesion: 0.33
Nodes (5): Decisions, Evidence, Follow-ups, Shipped, Sprint 6 — search, palette, preferences, and screenshot tooling (closed)

### Community 101 - "Project Plan — Part V-a: Phase-by-Phase Roadmap"
Cohesion: 0.18
Nodes (11): Gate rules, Milestones, Overview, Phase 0 — Setup and foundations (Week 0), Phase 1 — Core platform and auth (Sprint 1, W1–W2), Phase 2 — Issue tracking (Sprints 2–3, W3–W6), Phase 3 — Knowledge and collaboration (Sprints 4–5, W7–W10), Phase 4 — Discovery and migration prep (Sprints 6–7, W11–W14) (+3 more)

### Community 102 - "15. AI-assisted development and tooling"
Cohesion: 0.20
Nodes (10): 15.10 In-product AI (not in v1), 15.1 Principles, 15.2 Knowledge graph of the codebase: graphify, 15.5 `AGENTS.md` outline (repo root), 15.6 New Week 0 / Day 1 tasks, 15.7 Added definition of done (applies to every PR), 15.8 Open source and AI policy (for CONTRIBUTING.md), 15.9 New risks (add to section 12) (+2 more)

### Community 103 - "sprint5.spec.ts"
Cohesion: 0.16
Nodes (11): clearRateLimits(), createTestUser(), inviteTestUser(), upsertTestUser(), MailpitAddress, MailpitDetail, MailpitList, MailpitMessage (+3 more)

### Community 104 - "rank.ts"
Cohesion: 0.51
Nodes (8): BASE, generateKeyBetween(), generateNKeysBetween(), isValidRank(), nextRankForProject(), rankToValue(), rebalanceRanks(), valueToRank()

### Community 105 - "Feature roadmap — Jira and Confluence gaps"
Cohesion: 0.29
Nodes (7): 1. Current baseline (v0.1.x), 2. Jira Cloud gaps, 3. Confluence Cloud gaps, 4. Cross-cutting quality gaps, 5. Suggested sequencing, 6. Related documents, Feature roadmap — Jira and Confluence gaps

### Community 106 - "server/db.ts"
Cohesion: 0.16
Nodes (16): dynamic, GET(), WorkspaceEvent, dynamic, POST(), dynamic, WorkspaceLayout(), dynamic (+8 more)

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

### Community 113 - "import-runs.tsx"
Cohesion: 0.25
Nodes (8): badgeClass(), csvCell(), ImportRun, ImportRuns(), downloadReport(), RunStats, AdminImportsPage(), dynamic

### Community 114 - "context.ts"
Cohesion: 0.11
Nodes (9): handler(), isLocale(), Locale, LOCALE_COOKIE_NAME, locales, AuthContext, clientIp(), createContext() (+1 more)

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

### Community 120 - "Environment variables"
Cohesion: 0.22
Nodes (8): Authentication and email, Core, Environment variables, Examples, Importer CLI, Instance and logging, Notes, Storage

### Community 121 - "Sprint 3 — board, backlog, sprints, ranks"
Cohesion: 0.25
Nodes (7): Demo script, Follow-ups, Retro, Security review (Sprint 3 scope), Sprint 3 — board, backlog, sprints, ranks, Test evidence, What shipped

### Community 122 - "docker"
Cohesion: 0.25
Nodes (8): needs, runs-on, strategy, timeout-minutes, docker, target, fail-fast, matrix

### Community 123 - "postgres"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 125 - "WorkflowEditor"
Cohesion: 1.00
Nodes (3): WorkflowEditor(), reload(), run()

### Community 126 - "confluence-import.ts"
Cohesion: 0.11
Nodes (25): createImportRun(), deleteImportSecret(), appSecret, publishImportEvent(), saveImportSecret(), updateImportRun(), getPageCommentByExternalId(), getPageByExternalId() (+17 more)

### Community 127 - "ref_vitest"
Cohesion: 0.09
Nodes (17): nextConfig, rootPackage, withNextIntl, appSecret, migrationsFolder, runMigrations(), fixtureDirectory, fixtureDirectory (+9 more)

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

### Community 134 - "release.mjs"
Cohesion: 0.57
Nodes (6): fail(), git(), main(), nextVersion(), parseArgs(), ROOT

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

### Community 145 - "users/page.tsx"
Cohesion: 0.33
Nodes (4): AdminUsers(), PlaceholderRow(), AdminUsersPage(), dynamic

### Community 146 - "Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)"
Cohesion: 0.40
Nodes (5): 13.1 Week 0 — tooling and agent tasks (T0), 13.2 Week 0 — operational and product tasks (W0), 13.3 Day 1 (Monday of Sprint 1), 13.4 Done-before-Sprint-1 checklist (single view), Project Plan — Part IX: Week 0 and Day 1 Checklist (section 13)

### Community 147 - "Project Plan — complete document set"
Cohesion: 0.40
Nodes (5): Design artifacts, Product in one sentence, Project Plan — complete document set, Reading order, Rules that apply across all parts

### Community 148 - "layoutGantt"
Cohesion: 0.22
Nodes (9): `/p/[key]/timeline` — Timeline/Gantt, 6.6 Views, 8a.9 Timeline (`/p/[key]/timeline`), Sprint 7 — Timeline/Gantt + importer foundation (weeks 13–14), isMilestone(), layoutGantt(), pushIssue(), layout() (+1 more)

### Community 150 - "@dnd-kit/core"
Cohesion: 0.33
Nodes (4): @dnd-kit/core@6.3.1, nodemailer@10.6.3, nodemailer, @dnd-kit/core

### Community 151 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, @app/db@workspace:*, @app/editor@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, @app/db, @app/editor, drizzle-orm (+1 more)

### Community 152 - "environment"
Cohesion: 0.67
Nodes (4): STORAGE_DRIVER, STORAGE_LOCAL_PATH, environment, environment

### Community 153 - "Project Plan — Part VIII: Risks (section 12)"
Cohesion: 0.50
Nodes (4): 12.1 Risk register, 12.2 Escalation rules, 12.3 Residual risks accepted for v1, Project Plan — Part VIII: Risks (section 12)

### Community 158 - "confluence/page.tsx"
Cohesion: 0.39
Nodes (6): MappingBuilder(), copy(), download(), validate(), ConfluenceMappingPage(), dynamic

### Community 164 - "parseUtcDay"
Cohesion: 0.29
Nodes (7): onBarPointerDown(), onHandlePointerDown(), onRowlinePointerDown(), startDrag(), parseUtcDay(), spanFor(), day()

### Community 166 - "Sprint 1 — demo, retro, and security review"
Cohesion: 0.25
Nodes (7): Demo script (working software), Follow-ups, Retro, Security review (Sprint 1 scope), Sprint 1 — demo, retro, and security review, Test evidence, What shipped

### Community 180 - "tokenizeForSearch"
Cohesion: 0.43
Nodes (5): ReindexInput, reindexIssues(), reindexPages(), ReindexResult, reindexSearch()

### Community 186 - "Sprint 9 — Confluence Cloud importer (closed)"
Cohesion: 0.29
Nodes (6): Demo, Follow-ups, Retros, Security review, Shipped, Sprint 9 — Confluence Cloud importer (closed)

### Community 189 - "exports"
Cohesion: 0.33
Nodes (6): exports, ./gantt, ./page-templates, ./project-key, ./query, ./search-tokenize

### Community 190 - "Avatar"
Cohesion: 0.16
Nodes (13): NotificationRow, NotificationsPage(), relativeTime(), BacklogPage(), moveIssue(), reload(), run(), TypeIcon() (+5 more)

### Community 191 - "Confluence: what is not imported"
Cohesion: 0.40
Nodes (4): Confluence: what is not imported, Not imported, Related, What happens to unsupported content

### Community 196 - "scripts"
Cohesion: 0.67
Nodes (3): scripts, test, typecheck

## Knowledge Gaps
- **39 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Graph Report - Vectorize  (2026-12-04)` connect `Graph Report - Vectorize  (2026-12-04)` to `Communities (194 total, 37 thin omitted)`, `can`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `AppError` (e.g. with `Conventions` and `Rules of the codebase`) actually correct?**
  _`AppError` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Should `core/src/index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10256410256410256 - nodes in this community are weakly interconnected._
- **Why does `AppError` connect `AppError` to `core/src/index.ts`, `sprint1.integration.test.ts`, `core/src/notifications.ts`, `src/issues.ts`, `src/pages.ts`, `_app.ts`, `src/comments.ts`, `sql.ts`, `can`, `admin.ts`, `new-project-dialog.tsx`, `Sprint 1 — demo, retro, and security review`, `sprint1.integration.test.ts`, `totp.ts`, `assertCan`, `newId`, `src/sprints.ts`, `Project Plan — Part V: v1 Roadmap — 10 Sprints, Task by Task`, `db/src/index.ts`, `routers/imports.ts`, `Contributing to Vectorize`, `Graph Report - Vectorize  (2026-12-04)`, `Agent guide`, `Project Plan — Part V-a: Phase-by-Phase Roadmap`, `rank.ts`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Are the 21 inferred relationships involving `can()` (e.g. with `Request flow` and `3.5 tRPC routers`) actually correct?**
  _`can()` has 21 INFERRED edges - model-reasoned connections that need verification._
- **Should `Communities (194 total, 37 thin omitted)` be split into smaller, more focused modules?**
  _Cohesion score 0.012903225806451613 - nodes in this community are weakly interconnected._
- **Why does `Communities (191 total, 37 thin omitted)` connect `Communities (194 total, 37 thin omitted)` to `Graph Report - Vectorize  (2026-12-04)`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._