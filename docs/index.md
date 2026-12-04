---
layout: home

hero:
  name: Vectorize
  text: Calm, document-first work.
  tagline: Issues, decisions, and the pages behind them in one quiet workspace for small teams.
  actions:
    - theme: brand
      text: Read the features
      link: /features
    - theme: alt
      text: Release guide
      link: /release

features:
  - title: Product
    details: Issue tracking, four views, spaces, pages, search, comments, versions, and notifications.
    link: /features
  - title: Plan
    details: Foundations, feature specifications, design contract, roadmap, and post-v1 scope.
    link: /plan/
  - title: Deploy
    details: Single-host Docker, Vercel, migrations, backups, and the Confluence migration guide.
    link: /deploy/docker
  - title: Future
    details: A Jira-baseline feature backlog with priorities, sequencing, and explicit non-goals.
    link: /future-features
---

## Start here

| If you want to… | Read |
|---|---|
| Understand what ships today | [Features](/features) |
| Run the app | [Docker deployment](/deploy/docker) or [Vercel](/deploy/vercel) |
| Try the UI without PostgreSQL | [Mock server](/mock-server) |
| Cut a release | [Release guide](/release) |
| Migrate Confluence | [Confluence migration](/deploy/confluence-migration) |
| Contribute code | [Contributing](/contributing) |
| See what comes next | [Future features](/future-features) and [Post-v1 plan](/plan/16-post-v1) |
| Review the codebase | [Architecture](/architecture) and [Codebase audit](/audit/2026-12-03-codebase-audit) |

## Documentation conventions

- Documents describe shipped behavior first; planned work is marked explicitly.
- The plan in [`docs/plan/`](/plan/) is the source of truth for scope and acceptance criteria.
- English and Japanese are equal layout cases.
- Known gaps live in [Limitations](/limitations), not in optimistic release notes.
