# Project Plan — Part I: Foundations

*Status: v3.2 — reviewed, design-frozen, and complete. The plan is published as a set of linked documents (map below). Product name is TBD; this document uses the scope `@app/*`. Finalized inputs: content in English + Japanese; calm, document-first UI; green/teal accent with light and dark themes. Section numbers are stable across all parts.*

## Document map (read in this order)

| Part | Document | Contains |
|---|---|---|
| I | [00-foundations.md](00-foundations.md) — this file | 0 How to use, 1 Product summary and decisions, 2 Scope, 3 Architecture, 4 Conventions, 5 Data model |
| II | [06-feature-specifications.md](06-feature-specifications.md) | 6 Feature specifications (behavior and acceptance criteria) |
| III | [07-importers.md](07-importers.md) | 7 Confluence Cloud importer in v1; Jira Cloud importer post-v1 |
| IV | [08-design-system.md](08-design-system.md) | 8 Design system: tokens, typography, components, patterns |
| IV-a | [08a-ui-layouts.md](08a-ui-layouts.md) | 8-a Page layouts: routes, wireframes, states, responsive rules |
| V | [09-roadmap.md](09-roadmap.md) | 9 v1 roadmap: 10 sprints, task by task |
| V-a | [09a-phase-roadmap.md](09a-phase-roadmap.md) | Phase-by-phase roadmap, milestones, phase gates |
| VI | [10-ways-of-working.md](10-ways-of-working.md) | 10 Ways of working and quality |
| VII | [11-open-source-setup.md](11-open-source-setup.md) | 11 Open source setup |
| VIII | [12-risks.md](12-risks.md) | 12 Risks |
| IX | [13-week0-day1.md](13-week0-day1.md) | 13 Week 0 and Day 1 checklist |
| X | [14-appendices.md](14-appendices.md) | 14 Appendices: ADRs, glossary, decisions, open questions |
| XI | [15-ai-tooling.md](15-ai-tooling.md) | 15 AI-assisted development and tooling |
| XII | [16-post-v1.md](16-post-v1.md) | Post-v1/v2 plan: Jira Cloud importer, v1.1 candidates, later themes |

All parts together are the single source of truth. Change scope only through an ADR (appendix A); update the part you change in the same PR.

**Design artifacts:** [`docs/design/tokens.css`](../design/tokens.css) is the canonical token file (it becomes `packages/ui/src/tokens.css`); [`docs/design/mockups.html`](../design/mockups.html) is a browsable mockup of every main page, with light/dark and comfortable/compact toggles. These are visual contracts, not extra scope: Part IV and Part IV-a define them, and a UI PR updates the artifact and the spec together.

## Table of Contents — Part I

0. [How to use this document](#0-how-to-use-this-document)
1. [Product summary and final decisions](#1-product-summary-and-final-decisions)
2. [Scope: principles, non-goals, cut line](#2-scope-principles-non-goals-cut-line)
3. [Architecture and repository layout](#3-architecture-and-repository-layout)
4. [Conventions and configuration](#4-conventions-and-configuration)
5. [Data model](#5-data-model)

---

## 0. How to use this document

- Sections 1-2 explain **what** we build and what we deliberately do not.
- Sections 3-5 define **how** it is built (stack, repo, schema). Treat them as the default; change them only via a short ADR (Architecture Decision Record, see appendix A).
- Section 6 is the **behavioral spec** for each feature, with acceptance criteria.
- Section 7 is the **importer spec**, the riskiest part of the project.
- Sections 8 and 8-a are the **design system and page layouts**: tokens, typography (including Japanese), components, states, responsive rules, and keyboard models. They are final; changes go through a PR that edits the tokens file, the mockup, and the component gallery in the same change.
- Section 9 is the **work plan**: every task has an ID, an owner (Dev A / Dev B), an estimate in dev-days (`d`), and acceptance criteria. Copy these into the tracker (GitHub Issues at first, then the product itself).
- Section 13 is what to do before and on Monday morning.

Estimates assume each developer has ~8 productive days per 2-week sprint (10 days minus ~20% for reviews, meetings, and interruptions).

---

## 1. Product summary and final decisions

**One sentence:** a self-hosted, open source tool for teams of 10-50 that combines issue tracking and a wiki, with minimal configuration, and can import your existing Confluence Cloud data in v1; the Jira Cloud importer follows post-v1.

| Area | Decision |
|---|---|
| Users | Mid-size teams, 10-50 people per instance |
| Hosting | Self-hosted web app; Docker Compose is the primary install |
| Priorities | Docs/wiki and issue tracking, equally |
| Workflows | Fully custom per project (statuses + explicit transitions + optional rules) |
| Issue views | List/table, Kanban, Sprints/backlog, Timeline/Gantt |
| Dependencies | In v1 (blocks / blocked by / relates / duplicates); drawn on the Gantt |
| Docs editor | WYSIWYG block editor (Notion-like), ProseMirror/Tiptap |
| Login | Passwordless email (magic link + 6-digit code fallback) |
| Permissions | Roles per project and per space (Admin / Editor / Viewer) |
| Migration | In v1: Confluence Cloud pages. Jira Cloud issues are post-v1 (Part XII) |
| Stack | TypeScript, Next.js (React), Node.js, PostgreSQL |
| Team | **2 developers** (Dev A, Dev B) |
| License | **Open source from the start** (default recommendation: AGPL-3.0, see ADR-001) |
| Duration | **~20 weeks** (10 v1 two-week sprints), including pilot and release |
| Design | Calm, document-first (Notion-like); green/teal accent; light + dark themes; Inter plus system Japanese fonts; full spec in sections 8 and 8-a |
| Search | PostgreSQL full-text with CJK bigram tokenization (English + Japanese), see 6.10 |

### Assumptions (change early if wrong)

| Topic | Assumption |
|---|---|
| Atlassian source | Jira Cloud + Confluence Cloud (REST APIs with API tokens) |
| File storage | Local disk by default; S3-compatible optional |
| Email | An SMTP server is available (required for login) |
| Estimates | Story points by default; hours selectable per project |
| UI language | English and Japanese catalogs. English is the source; Japanese ships in v1 (task S10-07). Assumed because your content is Japanese; drop S10-07 if the UI can stay English |
| Content languages | **English + Japanese (confirmed).** Search uses CJK-aware tokenization (6.10, ADR-002). The editor, emails, and fonts are tested with Japanese from Sprint 1 |
| Instance model | One organization per deployment; no multi-tenancy |
| Guests | No external/guest accounts in v1 |

---

## 2. Scope: principles, non-goals, cut line

### 2.1 Design principles

1. **Zero-config first.** A new project works in 30 seconds with a default workflow. Advanced screens (workflow editor, permissions) exist but are never required.
2. **One way to do things.** One issue model with four views. One role model for projects and spaces. One editor for everything (issues, comments, pages).
3. **Fewer concepts than Jira.** No schemes, no screens, no issue-type configuration, no custom field builder.
4. **Boring technology.** One database (PostgreSQL) for data, search, and job queue. One language (TypeScript) everywhere.
5. **Self-hosting must be easy.** `docker compose up` and a magic-link login. Backups are `pg_dump` + one directory.
6. **Every setting needs a written justification** in the PR that adds it.

### 2.2 Non-goals for v1

- Plugin/marketplace system, public app ecosystem (a REST API and webhooks may follow after v1)
- Custom fields, issue type schemes, screen schemes, permission schemes, notification schemes
- Real-time multiplayer editing (v1 uses optimistic locking; Yjs can be added later)
- Service desk, on-call, automation rules engine, advanced dashboards/reporting
- Multi-tenant SaaS operation
- Native mobile apps (responsive web only)
- SSO/SAML/LDAP (OIDC SSO is a candidate for v1.1)
- Full-fidelity migration of Jira custom fields, automations, Confluence restrictions, and non-mapped macros (reported, not imported)
- Jira Cloud importer in v1 — post-v1/v2; v1 ships Confluence Cloud import and the shared importer foundation
- Third-party integrations (Slack, GitHub): post-v1
- AI features inside the product (summaries, semantic search): post-v1, opt-in only (see 15.10)

### 2.3 Cut line (if the schedule slips, cut in this order)

1. Confluence page *version history* import (latest version only)
2. Drag-to-create dependencies on the Gantt (create dependencies from the issue detail panel only)
3. Burndown chart
4. Email digest (keep instant emails)
5. Per-space page templates (keep 4 built-in templates)
6. Shared saved filters (keep personal)
7. Page diff view (keep restore)
8. Markdown import (keep export)

Never cut: permissions tests, importer idempotency, backup/restore, security review.

---

## 3. Architecture and repository layout

### 3.1 Process topology

```
                     ┌───────────────────────────────┐
 Browser ──HTTPS──▶  │ web  (Next.js, Node 22)        │
 (React, Tiptap)     │  - UI (App Router, RSC + client)│
                     │  - tRPC API  /api/trpc          │
                     │  - REST: /api/files, /api/events (SSE), /api/healthz
                     └──────────────┬────────────────┘
                                    │ SQL, LISTEN/NOTIFY
                     ┌──────────────▼────────────────┐
                     │ PostgreSQL 16+                 │
                     │  data · full-text search · job queue (pg-boss)
                     └──────────────▲────────────────┘
                                    │
                     ┌──────────────┴────────────────┐
                     │ worker (Node 22, same codebase)│
                     │  email · digests · snapshots · imports · search maintenance
                     └───────────────────────────────┘
 Files: local disk volume (default) or S3-compatible bucket
 Mail:  external SMTP server
```

Two deployable processes (`web`, `worker`) from one image; PostgreSQL is the only stateful dependency besides files.

### 3.2 Technology choices

| Concern | Choice | Why / notes |
|---|---|---|
| Language | TypeScript (strict) | One language end to end |
| Runtime | Node.js 22 LTS | |
| Package manager / monorepo | pnpm workspaces + Turborepo | Fast, simple caching |
| Web framework | Next.js (current stable, App Router) | Single deployable UI + API |
| API layer | tRPC + Zod | End-to-end types, fast iteration for 2 devs. REST/OpenAPI added later for public API |
| Database | PostgreSQL 16+ | |
| ORM / migrations | Drizzle ORM + drizzle-kit | SQL-close, typed, forward-only migrations |
| IDs | UUIDv7 generated in app (`uuidv7` package) | Time-ordered, index-friendly |
| Jobs | pg-boss | Postgres-backed queue, no Redis |
| Realtime | Server-Sent Events + Postgres `LISTEN/NOTIFY` | Simpler than WebSockets; enough for notifications/live updates |
| Auth | Custom magic-link module (about 300 lines) | No heavy auth dependency; see 6.1 |
| UI | Tailwind CSS v4 + shadcn/ui (Radix) + lucide icons | Tokens are CSS variables defined in section 8 |
| Fonts | `@fontsource-variable/inter` (self-hosted) + system Japanese fonts | No CDN calls; see 8.3 |
| Data fetching | tRPC + TanStack Query | |
| Tables / virtualization | TanStack Table, TanStack Virtual | |
| Drag and drop | dnd-kit | Kanban, backlog, page tree |
| Editor | Tiptap (ProseMirror) using only MIT-licensed extensions | **Verify each extension's license** before adopting; avoid paid "Pro" extensions. Fallback: BlockNote |
| Ordering | `fractional-indexing` | Rank strings for boards/backlog/page tree |
| Charts | visx or recharts | Burndown |
| Gantt | Custom SVG + pure layout functions | See 6.6 |
| Dates | date-fns (+ `@date-fns/tz`) | |
| i18n | next-intl (ICU messages) | `en` and `ja` catalogs; see S1-10 and S10-07 |
| Email | nodemailer + react-email templates | |
| Lint/format | Biome | One tool |
| Tests | Vitest, Testcontainers (Postgres), Playwright | |
| Logging | pino | Structured JSON logs |
| Container | Docker (multi-stage), Compose | Images published to GHCR (amd64 + arm64) |
| Boundaries / migration lint | dependency-cruiser, squawk | Enforce 3.3 rules and forward-only migrations in CI (see 15.3) |
| Hooks / commits / releases | lefthook, commitlint, release-please | Conventional Commits to changelog (see 15.3) |
| Security scans | gitleaks, CodeQL, license check, Renovate | See 15.3 |
| Property tests / load tests | fast-check, k6 | Pure-function properties; 6.15 budgets |
| AI dev tooling | graphify, `.claude/skills`, `AGENTS.md` | Dev-time only, never a runtime dependency; see section 15 |

### 3.3 Repository layout

```
/
├─ apps/
│  ├─ web/                    Next.js app (UI + tRPC + REST routes)
│  │  ├─ src/app/             routes (see 3.4)
│  │  ├─ src/components/      UI components
│  │  ├─ src/features/        feature folders: issues/, board/, backlog/, timeline/, pages/, search/, admin/
│  │  └─ src/server/          tRPC routers, context, SSE
│  └─ worker/                 pg-boss worker entry + CLI (`app <command>`)
├─ packages/
│  ├─ db/                     Drizzle schema, migrations, client, test harness
│  ├─ core/                   Domain logic (no framework imports): permissions, workflow engine,
│  │                          query parser, rank service, notifications service, issues/pages services
│  ├─ editor/                 ProseMirror schema, Tiptap extensions, <RichEditor>, <RichContent>,
│  │                          toPlainText, toMarkdown, fromMarkdown, extractReferences, ADF converter
│  ├─ importers/              Atlassian HTTP client, Confluence importer (v1), Jira importer (post-v1), fixtures
│  ├─ mail/                   Email templates + sender
│  ├─ storage/                Storage interface + local/S3 drivers
│  ├─ config/                 Zod-validated env config
│  └─ ui/                     Shared UI primitives (shadcn components, tokens)
├─ docs/                      User/admin docs site, adr/ (decision records), design/ (tokens, mockups)
├─ .claude/                   Project skills, subagents, hooks (section 15)
├─ AGENTS.md  CLAUDE.md       Rules for AI assistants (CLAUDE.md imports AGENTS.md)
├─ docker/                    Dockerfile, compose files, entrypoint scripts
├─ scripts/                   backup.sh, restore.sh, seed.ts, loadtest/
├─ .github/                   workflows, issue/PR templates, CODEOWNERS
├─ LICENSE  README.md  CONTRIBUTING.md  CODE_OF_CONDUCT.md  SECURITY.md
└─ turbo.json  pnpm-workspace.yaml  biome.json  tsconfig.base.json
```

**Dependency rules** (enforced in CI with dependency-cruiser, see 15.3):
- `core` may import `db`, `editor` (pure functions only), `config`. It must **not** import Next.js, React, or tRPC.
- `web` and `worker` call `core`; they contain no business rules.
- `importers` may import `core`, `db`, `editor`, `storage`.
- `editor` has no database access.

### 3.4 Routes (Next.js App Router)

| Route | Purpose |
|---|---|
| `/login`, `/login/verify` | Request link / code, confirm link |
| `/` | Home: my open issues, recent pages, recent activity |
| `/projects` | Project list + create |
| `/p/[key]/board` | Kanban (current sprint or all) |
| `/p/[key]/list` | List/table view |
| `/p/[key]/backlog` | Backlog + sprint planning |
| `/p/[key]/timeline` | Gantt |
| `/p/[key]/settings/{general,workflow,members,labels}` | Project settings |
| `/browse/[issueKey]` | Issue detail (e.g. `/browse/PROJ-123`), also opened as side panel |
| `/spaces` | Space list + create |
| `/s/[key]` | Space home (page tree) |
| `/s/[key]/p/[pageId]/[slug]` | Page view/edit |
| `/s/[key]/trash`, `/s/[key]/settings` | Trash, space settings and members |
| `/search` | Full search page (⌘K palette is global) |
| `/notifications` | Notification list |
| `/settings/profile` | Name, avatar, timezone, notification prefs |
| `/admin/{users,settings,imports}` | Instance admin |
| `/api/trpc/[trpc]` | tRPC |
| `/api/files/[id]` | Authenticated file download/preview |
| `/api/files/upload` | Multipart upload |
| `/api/events` | SSE stream for the signed-in user |
| `/api/healthz` | Liveness/readiness |
| `/dev/ui` | Component gallery (development builds only), also used for visual tests |

### 3.5 tRPC routers

`auth`, `users`, `projects`, `workflows`, `issues`, `issueLinks`, `sprints`, `labels`, `comments`, `timeline`, `spaces`, `pages`, `search`, `notifications`, `admin`, `imports`.

Rules: every procedure validates input with Zod, resolves the session user, and calls a `core` service that performs the permission check via `can()`.

---

## 4. Conventions and configuration

### 4.1 Coding conventions

- **Strict TypeScript**, no `any` without a comment. Zod schemas are the source of truth for API inputs.
- **Errors:** `core` throws `AppError(code, message, details?)`. Codes map to tRPC errors:
  `NOT_FOUND` (also used when the user lacks view permission, to avoid leaking existence), `FORBIDDEN`, `CONFLICT` (version mismatch), `BAD_REQUEST` (validation; workflow violations carry a `reason`), `RATE_LIMITED`.
- **Transactions:** every `core` service method that writes runs in one DB transaction and writes its activity event and notification rows in the same transaction.
- **Time:** timestamps are `timestamptz` (UTC). Start/due dates are `date` (no time zone). Scheduled jobs use `INSTANCE_TIMEZONE`.
- **IDs:** UUIDv7 everywhere internally. Human-facing issue keys are `PROJECTKEY-number`.
- **Soft delete:** `deleted_at` on issues, pages, comments, attachments. Hard-delete by a nightly job after 30 days.
- **Naming:** snake_case in DB, camelCase in TS (Drizzle mapping), kebab-case for files, PascalCase components.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `chore:`...). Squash-merge PRs.
- **Feature flags:** none in v1. Unfinished features stay on branches or behind `NEXT_PUBLIC_EXPERIMENTAL=1`.

### 4.2 Environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | yes | | `postgres://user:pass@host:5432/app` |
| `APP_URL` | yes | | Public base URL, used in emails and cookies |
| `APP_SECRET` | yes | | 32+ random bytes (base64). Encrypts import credentials; signs tokens |
| `INITIAL_ADMIN_EMAIL` | first run | | Creates the first admin user if no users exist |
| `SMTP_URL` | yes (prod) | | `smtp://user:pass@host:587` |
| `MAIL_FROM` | yes | | `Name <noreply@example.com>` |
| `MAIL_DEV_LOG` | no | `false` | Print login links to the console instead of sending |
| `ALLOWED_EMAIL_DOMAINS` | no | empty | Comma list. If set, anyone at these domains may self-register on first login |
| `SESSION_TTL_DAYS` | no | `30` | Sliding |
| `LOGIN_TOKEN_TTL_MINUTES` | no | `15` | |
| `STORAGE_DRIVER` | no | `local` | `local` or `s3` |
| `STORAGE_LOCAL_PATH` | no | `/data/files` | |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE` | if s3 | | |
| `MAX_UPLOAD_MB` | no | `25` | |
| `INSTANCE_TIMEZONE` | no | `UTC` | For digests, snapshots, due-soon jobs. Set it to your team's zone (e.g. `Asia/Tokyo`) |
| `DEFAULT_LOCALE` | no | `en` | `en` or `ja`. Used before a user picks a language, and for emails to users with no preference |
| `LOG_LEVEL` | no | `info` | |

All variables are parsed and validated at startup by `packages/config`; the process exits with a readable message if anything is missing.

### 4.3 Docker and local development

**Compose (production example)**: services `web`, `worker`, `postgres` (volume), optional `minio`. One image, two commands (`web`, `worker`). The entrypoint runs migrations under a Postgres advisory lock before starting.

**Compose (development)**: adds `mailpit` (SMTP sink with web UI on :8025) so magic links are visible without configuring email.

Local setup target (must work in under 10 minutes):

```bash
pnpm install
cp .env.example .env            # defaults point to compose Postgres + Mailpit
docker compose -f docker/compose.dev.yml up -d postgres mailpit
pnpm db:migrate
pnpm db:seed                    # demo project, space, 200 issues, 30 pages
pnpm dev                        # web + worker via turbo
```

### 4.4 CLI (`apps/worker`)

`pnpm app <command>` (also available in the container as `app <command>`):

| Command | Purpose |
|---|---|
| `db:migrate` | Apply migrations |
| `admin:create --email x` | Create/promote an admin |
| `import:confluence` | Run the v1 Confluence importer from the terminal (same code as the UI) |
| `import:jira` | Post-v1 Jira importer command (Part XII) |
| `search:reindex` | Rebuild search vectors |
| `ranks:rebalance --project KEY` | Rebalance issue ranks |
| `backup` / `restore` | Wrapper around `pg_dump`/`pg_restore` + files |

---

## 5. Data model

PostgreSQL 16+. Extensions: `citext`, `pg_trgm`. UUIDv7 primary keys generated by the application. Ranks use `COLLATE "C"`.

### 5.1 Identity and access

```sql
create type user_status as enum ('invited', 'active', 'deactivated');
create type member_role as enum ('viewer', 'editor', 'admin');
create type resource_type as enum ('project', 'space');

create table users (
  id uuid primary key,
  email citext not null unique,          -- placeholders: 'jira-<accountId>@placeholder.invalid'
  name text not null,
  avatar_attachment_id uuid,
  is_admin boolean not null default false,
  status user_status not null default 'invited',
  is_placeholder boolean not null default false,
  timezone text,
  locale text check (locale in ('en','ja')),   -- null = DEFAULT_LOCALE
  prefs jsonb not null default '{}',     -- notification prefs, UI prefs
  external_source text, external_id text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table sessions (
  id uuid primary key,
  user_id uuid not null references users on delete cascade,
  token_hash bytea not null unique,      -- sha256 of cookie token
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  user_agent text, ip inet
);

create table login_tokens (
  id uuid primary key,
  email citext not null,
  token_hash bytea not null unique,      -- magic link token
  code_hash bytea not null,              -- 6-digit code, hashed with per-row salt in app
  attempts int not null default 0,       -- code attempts; lock after 5
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  ip inet
);

create table memberships (
  id uuid primary key,
  user_id uuid not null references users on delete cascade,
  resource_type resource_type not null,
  resource_id uuid not null,
  role member_role not null,
  unique (user_id, resource_type, resource_id)
);
create index on memberships (resource_type, resource_id);

create table settings (key text primary key, value jsonb not null);
```

### 5.2 Projects, workflow, issues

```sql
create table projects (
  id uuid primary key,
  key varchar(10) not null unique,        -- uppercase letters/digits, starts with a letter
  name text not null,
  description text,
  default_role member_role,               -- null = private; otherwise every active user has at least this role
  estimate_unit text not null default 'points' check (estimate_unit in ('points','hours')),
  issue_counter int not null default 0,   -- allocate: UPDATE ... SET issue_counter = issue_counter + 1 RETURNING
  archived_at timestamptz,
  external_source text, external_id text,
  created_at timestamptz not null default now()
);

create type status_category as enum ('todo', 'in_progress', 'done');

create table statuses (
  id uuid primary key,
  project_id uuid not null references projects on delete cascade,
  name text not null,
  category status_category not null,
  color text,
  position int not null,
  is_initial boolean not null default false,
  external_id text,
  unique (project_id, name)
);
create unique index statuses_one_initial on statuses (project_id) where is_initial;

create table transitions (
  id uuid primary key,
  project_id uuid not null references projects on delete cascade,
  name text,                              -- e.g. "Start progress"; defaults to target status name
  from_status_id uuid references statuses on delete cascade,   -- null = from any status
  to_status_id uuid not null references statuses on delete cascade,
  rules jsonb not null default '{}',      -- {"requireAssignee":bool,"requireComment":bool}
  unique nulls not distinct (project_id, from_status_id, to_status_id)
);

create type issue_type as enum ('epic', 'story', 'task', 'bug', 'subtask');
create type issue_priority as enum ('lowest', 'low', 'medium', 'high', 'highest');

create table issues (
  id uuid primary key,
  project_id uuid not null references projects,
  number int not null,
  type issue_type not null default 'task',
  title text not null,
  body jsonb,                             -- ProseMirror JSON
  body_text text not null default '',     -- plain-text projection for search
  status_id uuid not null references statuses,
  assignee_id uuid references users,
  reporter_id uuid references users,
  priority issue_priority not null default 'medium',
  estimate numeric(8,2),
  start_date date, due_date date,
  parent_id uuid references issues,
  sprint_id uuid,                         -- FK added after sprints
  rank text not null collate "C",
  resolved_at timestamptz,
  version int not null default 1,         -- optimistic locking
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_title text not null default '',   -- tokenized title, written by the app (see 5.6)
  search_body text not null default '',    -- tokenized body_text, written by the app
  search_vector tsvector generated always as
    (setweight(to_tsvector('simple', search_title), 'A') ||
     setweight(to_tsvector('simple', search_body), 'B')) stored,
  external_source text, external_id text, external_url text, external_updated_at timestamptz,
  unique (project_id, number),
  check (due_date is null or start_date is null or due_date >= start_date)
);
create index on issues (project_id, status_id) where deleted_at is null;
create index on issues (project_id, rank) where deleted_at is null;
create index on issues (assignee_id) where deleted_at is null;
create index on issues (sprint_id, rank) where deleted_at is null;
create index on issues (parent_id);
create index issues_search on issues using gin (search_vector);
create index issues_title_trgm on issues using gin (title gin_trgm_ops);
create unique index issues_external on issues (external_source, external_id) where external_id is not null;

create table issue_key_aliases (          -- old keys from moved/renamed Jira issues
  project_id uuid not null references projects,
  key text not null,                      -- e.g. 'OLD-12'
  issue_id uuid not null references issues,
  primary key (key)
);

create type link_type as enum ('blocks', 'relates', 'duplicates');
create table issue_links (
  id uuid primary key,
  source_issue_id uuid not null references issues on delete cascade,  -- "source blocks target"
  target_issue_id uuid not null references issues on delete cascade,
  type link_type not null,
  created_by uuid references users,
  created_at timestamptz not null default now(),
  unique (source_issue_id, target_issue_id, type),
  check (source_issue_id <> target_issue_id)
);
create index on issue_links (target_issue_id);

create type sprint_state as enum ('planned', 'active', 'closed');
create table sprints (
  id uuid primary key,
  project_id uuid not null references projects on delete cascade,
  name text not null,
  goal text,
  start_date date, end_date date,
  state sprint_state not null default 'planned',
  started_at timestamptz, closed_at timestamptz,
  external_id text
);
create unique index one_active_sprint on sprints (project_id) where state = 'active';
alter table issues add foreign key (sprint_id) references sprints on delete set null;

create table sprint_daily_stats (          -- burndown
  sprint_id uuid not null references sprints on delete cascade,
  day date not null,
  scope numeric not null,                  -- total estimate in sprint at snapshot
  remaining numeric not null,              -- estimate of not-done issues
  issue_count int not null, remaining_count int not null,
  primary key (sprint_id, day)
);

create table labels (
  id uuid primary key,
  project_id uuid not null references projects on delete cascade,
  name text not null, color text,
  unique (project_id, name)
);
create table issue_labels (
  issue_id uuid references issues on delete cascade,
  label_id uuid references labels on delete cascade,
  primary key (issue_id, label_id)
);

create table issue_events (                -- activity/history
  id uuid primary key,
  issue_id uuid not null references issues on delete cascade,
  actor_id uuid references users,
  type text not null,                      -- created, field_changed, transitioned, linked, commented, ...
  payload jsonb not null,                  -- {field, from, to} etc.
  created_at timestamptz not null default now()
);
create index on issue_events (issue_id, created_at);

create table saved_filters (
  id uuid primary key,
  owner_id uuid not null references users on delete cascade,
  project_id uuid references projects on delete cascade,
  name text not null, query text not null,
  view text not null default 'list',
  shared boolean not null default false
);
```

### 5.3 Spaces and pages

```sql
create table spaces (
  id uuid primary key,
  key varchar(10) not null unique,
  name text not null, description text,
  default_role member_role,
  home_page_id uuid,
  archived_at timestamptz,
  external_source text, external_id text,
  created_at timestamptz not null default now()
);

create table pages (
  id uuid primary key,
  space_id uuid not null references spaces,
  parent_id uuid references pages,
  title text not null,
  body jsonb not null,
  body_text text not null default '',
  rank text not null collate "C",           -- order among siblings
  version int not null default 1,           -- optimistic locking
  tags text[] not null default '{}',
  is_template boolean not null default false,
  created_by uuid references users, updated_by uuid references users,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  search_title text not null default '',   -- tokenized title, written by the app (see 5.6)
  search_body text not null default '',    -- tokenized body_text, written by the app
  search_vector tsvector generated always as
    (setweight(to_tsvector('simple', search_title), 'A') ||
     setweight(to_tsvector('simple', search_body), 'B')) stored,
  external_source text, external_id text, external_url text, external_updated_at timestamptz
);
create index on pages (space_id, parent_id, rank) where deleted_at is null;
create index pages_search on pages using gin (search_vector);
create index pages_title_trgm on pages using gin (title gin_trgm_ops);
create unique index pages_external on pages (external_source, external_id) where external_id is not null;

create table page_versions (
  id uuid primary key,
  page_id uuid not null references pages on delete cascade,
  version int not null,
  title text not null, body jsonb not null,
  author_id uuid references users,
  created_at timestamptz not null default now(),
  unique (page_id, version)
);
```

### 5.4 Shared tables

```sql
create table comments (
  id uuid primary key,
  issue_id uuid references issues on delete cascade,
  page_id uuid references pages on delete cascade,
  parent_comment_id uuid references comments,
  author_id uuid references users,
  body jsonb not null, body_text text not null default '',
  resolved_at timestamptz,                  -- page comments only
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  external_source text, external_id text,
  check ((issue_id is not null)::int + (page_id is not null)::int = 1)
);

create table attachments (
  id uuid primary key,
  issue_id uuid references issues on delete cascade,
  page_id uuid references pages on delete cascade,
  uploader_id uuid references users,
  filename text not null, mime text not null, size bigint not null,
  storage_key text not null, sha256 bytea,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  external_source text, external_id text
);

create table entity_links (                 -- references found in content, for backlinks
  source_type text not null,                -- 'issue' | 'page' | 'comment'
  source_id uuid not null,
  target_type text not null,                -- 'issue' | 'page' | 'user'
  target_id uuid not null,
  primary key (source_type, source_id, target_type, target_id)
);
create index on entity_links (target_type, target_id);

create table watchers (
  user_id uuid references users on delete cascade,
  issue_id uuid references issues on delete cascade,
  page_id uuid references pages on delete cascade,
  created_at timestamptz not null default now(),
  check ((issue_id is not null)::int + (page_id is not null)::int = 1)
);
create unique index on watchers (user_id, issue_id) where issue_id is not null;
create unique index on watchers (user_id, page_id) where page_id is not null;

create table notifications (
  id uuid primary key,
  user_id uuid not null references users on delete cascade,
  type text not null,
  actor_id uuid references users,
  issue_id uuid references issues on delete cascade,
  page_id uuid references pages on delete cascade,
  payload jsonb not null default '{}',
  read_at timestamptz,
  emailed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on notifications (user_id, read_at, created_at desc);

create table import_runs (
  id uuid primary key,
  source text not null,                     -- 'jira_cloud' | 'confluence_cloud'
  status text not null,                     -- queued, running, succeeded, failed, cancelled
  dry_run boolean not null default false,
  config jsonb not null,                    -- mappings, selected projects/spaces (NO secrets)
  stats jsonb not null default '{}',
  started_by uuid references users,
  started_at timestamptz, finished_at timestamptz,
  created_at timestamptz not null default now()
);
create table import_items (
  id uuid primary key,
  run_id uuid not null references import_runs on delete cascade,
  kind text not null,                       -- project, status, issue, page, comment, attachment, user, link...
  external_id text not null, internal_id uuid,
  outcome text not null,                    -- created, updated, skipped, failed, warning
  message text
);
create index on import_items (run_id, outcome);
```

### 5.5 Data rules and notes

- **Issue number allocation:** `UPDATE projects SET issue_counter = issue_counter + 1 WHERE id = $1 RETURNING issue_counter` inside the creating transaction.
- **Hierarchy rules** (validated in `core`): `epic` has no parent; `story/task/bug` parent must be an `epic` (optional); `subtask` parent must be a `story/task/bug` (required). Max depth 3.
- **Ranks:** one project-wide `rank` per issue, shared by backlog and board (like Jira). Page ranks are per sibling group. Use `generateKeyBetween(prev, next)`. If two neighbors have equal ranks (rare race), the move service re-generates after locking neighbors; `ranks:rebalance` repairs a whole project.
- **Search vectors** are built from app-tokenized text (`search_title`, `search_body`) with the `simple` configuration, so English and Japanese both work. Titles also get trigram indexes. See 5.6 and 6.10.
- **Plain text projection:** `body_text` is recomputed by `editor.toPlainText(doc)` on every write.
- **Migrations:** forward-only, reviewed in PR, never edited after merge. Data backfills are separate migrations.
- **Seed data:** `pnpm db:seed` generates a demo dataset and, with `--scale large`, 100k issues + 10k pages for performance testing.

### 5.6 Schema amendments from finalization

These supersede earlier DDL where they differ. The DDL above already includes the search-column and `users.locale` changes; the tables below are new.

```sql
-- Rate limiting without Redis (login, uploads, search). Rows older than 1 day are purged nightly.
create table rate_limits (
  key text not null,                        -- e.g. 'login:email:a@b.com', 'login:ip:1.2.3.4'
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

-- Import credentials live here, encrypted with APP_SECRET (AES-256-GCM), never in import_runs.config
-- or in the pg-boss job payload. Deleted when the run ends or is cancelled; purged after 7 days regardless.
create table import_secrets (
  run_id uuid primary key references import_runs on delete cascade,
  ciphertext bytea not null,
  created_at timestamptz not null default now()
);
```

Notes:
- `search_title` and `search_body` are produced by `tokenizeForSearch()` (see 6.10) in the same service call that writes `title`/`body_text`. A migration test asserts that a title containing Japanese produces a non-empty `search_vector`.
- Comments are **not** indexed for search in v1 (issues and pages only). Add later with the same two columns.
- Everything here belongs in the first migrations (Sprint 1 for identity/issues, Sprint 5 for spaces/pages); there is no "later schema rewrite".

