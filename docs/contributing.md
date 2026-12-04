# Contributing

The canonical contributor guide is [`CONTRIBUTING.md`](https://github.com/SAR-dev/Vectorize/blob/develop/CONTRIBUTING.md)
at the repository root. This page is the documentation-site mirror of the essentials.

## Quick start

```bash
pnpm install
cp .env.example .env
docker compose -f docker/compose.dev.yml up -d
pnpm db:migrate
pnpm db:seed
pnpm dev
```

To run the UI without PostgreSQL or Mailpit, use the [mock server](/mock-server):

```bash
pnpm dev:mock
```

## Before reporting completion

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm boundaries
pnpm build
pnpm test:e2e
pnpm docs:build
```

## Rules

- Use Conventional Commits, single line only.
- Keep `packages/core` free of Next.js, React, and tRPC imports.
- Add an authorization test for every new procedure.
- Test Japanese text when touching the editor, search, email, or file names.
- Never edit a merged migration.
- Use design tokens instead of raw colors, spacing, radii, shadows, or z-index values.
- Update the relevant doc when behavior or scope changes.
- Keep `docs/limitations.md` honest.

See the [full guide](https://github.com/SAR-dev/Vectorize/blob/develop/CONTRIBUTING.md) for the
branch model, security rules, migration policy, and pull-request checklist.
