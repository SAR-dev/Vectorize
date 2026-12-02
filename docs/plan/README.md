# Project Plan — complete document set

*v3.2 — reviewed and design-frozen. The plan is split into linked parts so each one stays readable and editable. Section numbers are stable across parts; "section 6" always means [Part II](06-feature-specifications.md), no matter which file you are in.*

## Product in one sentence

A self-hosted, open source tool for teams of 10–50 that combines issue tracking and a wiki, with minimal configuration, and can import existing Confluence Cloud data in v1, with the Jira Cloud importer planned post-v1. Two developers, 10 v1 two-week sprints (~20 weeks), TypeScript / Next.js / PostgreSQL. Content and UI in English and Japanese; calm, document-first UI; green/teal accent; light and dark themes.

## Reading order

| # | Document | What it answers |
|---|---|---|
| I | [00-foundations.md](00-foundations.md) | What we build, what we do not, stack, repo, conventions, schema |
| II | [06-feature-specifications.md](06-feature-specifications.md) | How every feature behaves; testable acceptance criteria |
| III | [07-importers.md](07-importers.md) | How Confluence Cloud data comes in during v1; the Jira Cloud importer is the post-v1 extension |
| IV | [08-design-system.md](08-design-system.md) | Final design tokens, typography (incl. Japanese), components, patterns, visual tests |
| IV-a | [08a-ui-layouts.md](08a-ui-layouts.md) | Approved page layouts: routes, wireframes, states, responsive rules, keyboard model |
| V | [09-roadmap.md](09-roadmap.md) | Every task: ID, owner, estimate in dev-days, AC reference |
| V-a | [09a-phase-roadmap.md](09a-phase-roadmap.md) | Phase-by-phase roadmap: goals, milestones, exit criteria, gates |
| VI | [10-ways-of-working.md](10-ways-of-working.md) | Sprint rhythm, quality gates, definition of done, release process |
| VII | [11-open-source-setup.md](11-open-source-setup.md) | License, community files, CI, publishing, governance |
| VIII | [12-risks.md](12-risks.md) | Risks, early signals, mitigations, owners |
| IX | [13-week0-day1.md](13-week0-day1.md) | Week 0 and Monday-morning checklist (incl. T0-01…T0-07) |
| X | [14-appendices.md](14-appendices.md) | ADRs (AGPL, CJK search), glossary, decision log, open questions |
| XI | [15-ai-tooling.md](15-ai-tooling.md) | Agents, graphify, skills, hooks, CI guards, AI policy |
| XII | [16-post-v1.md](16-post-v1.md) | Post-v1/v2 plan: v1.1 candidates, Jira Cloud importer, and later themes |

## Design artifacts

| Artifact | Purpose |
|---|---|
| [`../design/tokens.css`](../design/tokens.css) | Canonical token values; becomes `packages/ui/src/tokens.css`. Edit together with Part IV. |
| [`../design/mockups.html`](../design/mockups.html) | Browsable mockup of every main page; open it in a browser. Screen switcher, light/dark, comfortable/compact. |
| [`../design/mockups.css`](../design/mockups.css) | Mockup-only layout styles. Product components must use the tokens and component specs, not this file. |

## Rules that apply across all parts

- **Never cut:** permissions tests, importer idempotency, backup/restore, security review (Part I §2.3).
- **Cut in this order** if the schedule slips: Confluence version-history import → Gantt drag-to-link → burndown → email digest → per-space templates → shared filters → page diff → Markdown import (Part I §2.3).
- **Estimates** assume ~8 productive days per developer per 2-week sprint; each task has an ID, an owner (Dev A / Dev B), and an estimate in dev-days (`d`).
- **Source of truth:** this document set. Changes to sections 3–5 (architecture, conventions, data model) require an ADR from [Part X](14-appendices.md); update the affected part in the same PR.
- **Product name:** TBD. Until it is chosen, the scope is `@app/*`. Pick the name in Week 0 (task W0-01) and replace the scope with a find-and-replace across all parts.
