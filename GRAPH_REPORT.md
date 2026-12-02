# Graph Report - Vectorize  (2026-12-02)

## Corpus Check

- cluster-only mode — file stats not available

## Summary

- 742 nodes · 1372 edges · 58 communities (48 shown, 10 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness

- Built from commit: `ea81599b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)

- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55

## God Nodes (most connected - your core abstractions)

1. `AppError` - 20 edges
2. `next` - 19 edges
3. `requestLogin()` - 16 edges
4. `next-intl` - 16 edges
5. `compilerOptions` - 16 edges
6. `authRouter` - 14 edges
7. `typescript` - 14 edges
8. `createProject()` - 13 edges
9. `completeLogin()` - 12 edges
10. `verifyLoginCode()` - 12 edges

## Surprising Connections (you probably didn't know these)

- `@types/node@26.6.11` --declares--> `@types/node` [EXTRACTED]
  packages/config/package.json → apps/web/package.json
- `typescript@5.9.3` --declares--> `typescript` [EXTRACTED]
  packages/config/package.json → package.json
- `typescript@5.9.3` --declares--> `typescript` [EXTRACTED]
  apps/web/package.json → package.json
- `typescript@5.9.3` --declares--> `typescript` [EXTRACTED]
  apps/worker/package.json → package.json
- `typescript@5.9.3` --declares--> `typescript` [EXTRACTED]
  packages/core/package.json → package.json

## Import Cycles

- None detected.

## Communities (58 total, 10 thin omitted)

### Community 0 - "Community 0"

Cohesion: 0.06
Nodes (67): buildLoginEmail(), completeLogin(), consumeToken(), emailDomain(), enforceVerifyLimit(), escapeHtml(), invalidLoginError(), isEmailDomainAllowed() (+59 more)

### Community 1 - "Community 1"

Cohesion: 0.07
Nodes (37): Context, deliverEmail(), getTransporter(), authRouter, codeInput, emailInput, finishLogin(), scheduleLoginEmail() (+29 more)

### Community 2 - "Community 2"

Cohesion: 0.06
Nodes (36): description, devDependencies, @biomejs/biome@2.6.9, dependency-cruiser@18.9.0, @playwright/test@1.65.2, postgres@4.2.0, turbo@2.11.13, typescript@5.9.3 (+28 more)

### Community 3 - "Community 3"

Cohesion: 0.06
Nodes (34): bytea, citext, inet, issueKeyAliases, issueLabels, issueLinks, issuePriority, IssuePriority (+26 more)

### Community 4 - "Community 4"

Cohesion: 0.17
Nodes (17): NewProjectDialog(), dynamic, ProjectsPage(), LocaleSelector(), dynamic, ProfileSettingsPage(), AuthContext, getDatabase() (+9 more)

### Community 5 - "Community 5"

Cohesion: 0.10
Nodes (25): dependencies, @app/db@workspace:*, drizzle-orm@0.45.4, uuidv7@1.2.1, devDependencies, testcontainers@12.2.2, @testcontainers/postgresql@12.2.2, typescript@5.9.3 (+17 more)

### Community 6 - "Community 6"

Cohesion: 0.19
Nodes (18): CreateProjectForm(), onNameChange(), WorkflowId, defaultRoleForAccess(), normalizeProjectKey(), PROJECT_KEY_PATTERN, ProjectAccess, ProjectKeyError (+10 more)

### Community 7 - "Community 7"

Cohesion: 0.09
Nodes (22): files, includes, formatter, enabled, indentStyle, indentWidth, lineWidth, quoteStyle (+14 more)

### Community 8 - "Community 8"

Cohesion: 0.10
Nodes (20): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, image (+12 more)

### Community 9 - "Community 9"

Cohesion: 0.13
Nodes (19): dotenv@18.0.10, dotenv, dependencies, uuidv7@1.2.1, devDependencies, dotenv@18.0.10, drizzle-kit@0.31.11, tsx@4.23.15 (+11 more)

### Community 10 - "Community 10"

Cohesion: 0.20
Nodes (11): SessionRow, isRateLimited(), LoginForm(), requestLink(), verifyCode(), LoginPage(), metadata, trpc (+3 more)

### Community 11 - "Community 11"

Cohesion: 0.16
Nodes (15): newId(), baseSettings, createIssue(), createUser(), request(), settings(), verifyCode(), verifyToken() (+7 more)

### Community 12 - "Community 12"

Cohesion: 0.13
Nodes (16): dependencies, zod@4.6.7, devDependencies, @types/node@26.6.11, typescript@5.9.3, vitest@5.1.2, exports, vitest (+8 more)

### Community 13 - "Community 13"

Cohesion: 0.15
Nodes (6): WorkspaceLayout(), AppShell(), NavLink(), primaryNav, secondaryNav, lucide-react

### Community 14 - "Community 14"

Cohesion: 0.12
Nodes (16): compilerOptions, allowJs, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution (+8 more)

### Community 15 - "Community 15"

Cohesion: 0.13
Nodes (14): dependsOn, outputs, cache, persistent, globalPassThroughEnv, $schema, tasks, build (+6 more)

### Community 16 - "Community 16"

Cohesion: 0.14
Nodes (14): dependencies, @app/ui@workspace:*, lucide-react@1.86.0, next@16.4.6, next-intl@4.16.2, react-dom@19.3.1, @trpc/client@11.35.2, @trpc/server@11.35.2 (+6 more)

### Community 17 - "Community 17"

Cohesion: 0.16
Nodes (13): dependencies, @app/db@workspace:*, uuidv7@1.2.1, @app/db, uuidv7, name, private, scripts (+5 more)

### Community 18 - "Community 18"

Cohesion: 0.15
Nodes (13): devDependencies, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/node@26.6.11, @types/nodemailer@8.0.2, @types/react@19.3.3, @types/react-dom@19.3.0, typescript@5.9.3 (+5 more)

### Community 19 - "Community 19"

Cohesion: 0.23
Nodes (10): beginLogin(), escapeRegExp(), LoginMail, MailpitAddress, MailpitDetail, MailpitList, MailpitMessage, parseLoginMail() (+2 more)

### Community 20 - "Community 20"

Cohesion: 0.18
Nodes (11): typescript, devDependencies, typescript@5.9.3, exports, ./tokens.css, name, private, scripts (+3 more)

### Community 21 - "Community 21"

Cohesion: 0.18
Nodes (10): compilerOptions, baseUrl, incremental, jsx, noEmit, paths, plugins, exclude (+2 more)

### Community 22 - "Community 22"

Cohesion: 0.22
Nodes (8): IssueEventInput, RateLimitInput, RateLimitResult, Transaction, TransactionCallback, withTransaction(), issueEvents, rateLimits

### Community 23 - "Community 23"

Cohesion: 0.20
Nodes (10): env, ALLOWED_EMAIL_DOMAINS, APP_SECRET, APP_URL, DATABASE_URL, DEFAULT_LOCALE, INSTANCE_TIMEZONE, MAIL_DEV_LOG (+2 more)

### Community 24 - "Community 24"

Cohesion: 0.28
Nodes (4): nextConfig, withNextIntl, loadRootEnv(), seed()

### Community 25 - "Community 25"

Cohesion: 0.22
Nodes (8): @app/core@workspace:*, nodemailer@10.6.3, name, private, type, version, @app/core, nodemailer

### Community 26 - "Community 26"

Cohesion: 0.42
Nodes (8): COMMANDS, createAdmin(), databaseUrl(), main(), migrate(), printHelp(), startWorker(), runMigrations()

### Community 27 - "Community 27"

Cohesion: 0.36
Nodes (4): isLocale(), Locale, LOCALE_COOKIE_NAME, locales

### Community 28 - "Community 28"

Cohesion: 0.25
Nodes (6): react@19.3.1, accentTokens, neutralTokens, semanticTokens, typeRows, react

### Community 29 - "Community 29"

Cohesion: 0.25
Nodes (8): @types/node, devDependencies, tsx@4.23.15, @types/node@26.6.11, typescript@5.9.3, tsx, @types/node@26.6.11, @types/node@26.6.11

### Community 30 - "Community 30"

Cohesion: 0.29
Nodes (4): handler(), clientIp(), createContext(), appRouter

### Community 31 - "Community 31"

Cohesion: 0.32
Nodes (6): dynamic, metadata, VerifyPage(), VerifyPageProps, VerifyForm(), peekLoginToken()

### Community 32 - "Community 32"

Cohesion: 0.25
Nodes (7): name, on, pull_request, push, permissions, contents, branches

### Community 33 - "Community 33"

Cohesion: 0.29
Nodes (8): steps, verify, if, run, uses, runs-on, steps, timeout-minutes

### Community 34 - "Community 34"

Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 35 - "Community 35"

Cohesion: 0.25
Nodes (8): with, cache, fetch-depth, name, node-version, path, retention-days, version

### Community 36 - "Community 36"

Cohesion: 0.29
Nodes (7): runs-on, services, timeout-minutes, e2e, image, ports, mailpit

### Community 37 - "Community 37"

Cohesion: 0.29
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 38 - "Community 38"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 40 - "Community 40"

Cohesion: 0.33
Nodes (6): GITHUB_TOKEN, jobs, secret-scan, runs-on, steps, env

### Community 41 - "Community 41"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 42 - "Community 42"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 43 - "Community 43"

Cohesion: 0.33
Nodes (6): scripts, db:generate, db:migrate, db:seed, test, typecheck

### Community 44 - "Community 44"

Cohesion: 0.60
Nodes (4): createDatabase(), Database, DatabaseOptions, Sql

### Community 45 - "Community 45"

Cohesion: 0.33
Nodes (5): compilerOptions, noEmit, types, extends, include

### Community 46 - "Community 46"

Cohesion: 0.40
Nodes (5): scripts, build, dev, start, typecheck

### Community 49 - "Community 49"

Cohesion: 0.67
Nodes (3): @app/config@workspace:_, @app/config, @app/config@workspace:_

### Community 52 - "Community 52"

Cohesion: 0.67
Nodes (3): exports, ./migrate, ./schema

## Knowledge Gaps

- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions

_Questions this graph is uniquely positioned to answer:_

- **Why does `typescript` connect `Community 20` to `Community 2`, `Community 5`, `Community 9`, `Community 12`, `Community 17`, `Community 18`, `Community 25`, `Community 29`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06498599439775911 - nodes in this community are weakly interconnected._
- **Why does `next` connect `Community 10` to `Community 1`, `Community 4`, `Community 6`, `Community 13`, `Community 47`, `Community 16`, `Community 50`, `Community 24`, `Community 25`, `Community 27`, `Community 31`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07142857142857142 - nodes in this community are weakly interconnected._
- **Why does `@testcontainers/postgresql` connect `Community 5` to `Community 11`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.06116642958748222 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._

---

## Project notes (curated)

This part is maintained by the team; the sections above are graphify output.

**Snapshot:** code-only AST extraction, no LLM tokens. `graphify-out/` is ignored; only this report
is committed. Community names are placeholders until an LLM labeling backend is configured.

### Entry points

| Area                | Start here                                                                   |
| ------------------- | ---------------------------------------------------------------------------- |
| Identity and access | `packages/core/src/authz.ts`, `packages/core/src/auth/service.ts`            |
| Project creation    | `packages/core/src/projects.ts`, `packages/core/src/workflows.ts`            |
| Persistence         | `packages/db/src/schema.ts`                                                  |
| Request boundary    | `apps/web/src/server/context.ts`, `apps/web/src/server/trpc.ts`              |
| Auth UI             | `apps/web/src/app/login`, `apps/web/src/server/routers/auth.ts`              |
| Project UI          | `apps/web/src/app/(app)/projects`, `apps/web/src/server/routers/projects.ts` |

### Update workflow

```bash
graphify update .                               # after code changes (AST only)
graphify cluster-only . --no-label --no-viz     # at sprint end
cp graphify-out/GRAPH_REPORT.md GRAPH_REPORT.md
```

Query examples:

```bash
graphify query "how is a login token consumed?"
graphify path "authRouter" "createProject()"
graphify explain "AuthSettings"
```

The graph is a navigation aid, not proof of behavior. Verify important findings in source and tests.
