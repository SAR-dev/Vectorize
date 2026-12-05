# TODO: Corporate UI pass

Vectorize is a Jira replacement, so every page should read as a corporate, dense, professional
tool: neutral palette, tight spacing, consistent tables/forms, no marketing-style decoration
inside the app. Tokens live in `packages/ui/src/tokens.css`; rules in `docs/ui-guide.md`.

Routes are relative to `apps/web/src/app`, grouped by parent directory. Tick a page when its
layout, spacing, typography, forms/tables, and light + dark themes have been reviewed.

## Global (cross-cutting)

- [x] Tokens: corporate palette, type scale, density (`packages/ui/src/tokens.css`)
- [x] App shell: sidebar, top bar, search field (`components/app-shell.tsx`). Sidebar density moved to `--row-height`, tokenised key text size
- [x] Project shell: project nav and header (`components/project-shell.tsx`). Rail density and "All projects" icon fixed
- [x] Space shell (`components/space-shell.tsx`). Switcher now matches the project shell dropdown
- [x] Shared primitives: buttons, inputs, tables, badges, empty states (`/dev/ui` gallery)
- [x] Dev tool badge overlay overlapping the sidebar in screenshots

## `/` (root)

- [x] `(app)/page.tsx`: Home
- [ ] `landing/page.tsx`: Landing (stats strip and footer alignment fixed; not rendered, needs a signed-out check)

## `login/`

- [x] `login/page.tsx`: Sign in
- [ ] `login/verify/page.tsx`: Verify code
- [ ] `login/2fa/page.tsx`: Two-factor

## `(app)/dashboards/`

- [x] `dashboards/page.tsx`: Dashboards

## `(app)/projects/`

- [x] `projects/page.tsx`: Project list (was a bug: page read the cookie directly and ignored mock mode; now uses `getSessionAuth`)

## `(app)/browse/`

- [x] `browse/[issueKey]/page.tsx`: Issue full page

## `(app)/notifications/`

- [x] `notifications/page.tsx`: Notifications

## `(app)/search/`

- [x] `search/page.tsx`: Search results

## `(app)/settings/`

- [x] `settings/profile/page.tsx`: Profile

## `(app)/spaces/`

- [x] `spaces/page.tsx`: Space list

## `(app)/s/[key]/`

- [x] `s/[key]/page.tsx`: Space home
- [ ] `s/[key]/[pageId]/page.tsx`: Page view/editor
- [ ] `s/[key]/settings/page.tsx`: Space settings

## `(app)/p/[key]/`

- [ ] `p/[key]/page.tsx`: Project summary
- [ ] `p/[key]/list/page.tsx`: List view
- [ ] `p/[key]/board/page.tsx`: Board view
- [ ] `p/[key]/backlog/page.tsx`: Backlog
- [ ] `p/[key]/timeline/page.tsx`: Timeline
- [ ] `p/[key]/releases/page.tsx`: Releases
- [ ] `p/[key]/trash/page.tsx`: Trash

## `(app)/p/[key]/reports/`

- [ ] `p/[key]/reports/page.tsx`: Reports
- [ ] `p/[key]/reports/time/page.tsx`: Time report

## `(app)/p/[key]/settings/`

- [x] `p/[key]/settings/page.tsx`: General
- [x] `p/[key]/settings/access/page.tsx`: Access
- [x] `p/[key]/settings/members/page.tsx`: Members
- [x] `p/[key]/settings/roles/page.tsx`: Roles
- [x] `p/[key]/settings/permissions/page.tsx`: Permissions
- [x] `p/[key]/settings/issue-types/page.tsx`: Issue types
- [x] `p/[key]/settings/workflow/page.tsx`: Workflow
- [x] `p/[key]/settings/fields/page.tsx`: Fields
- [x] `p/[key]/settings/custom-fields/page.tsx`: Custom fields
- [x] `p/[key]/settings/automation/page.tsx`: Automation
- [x] `p/[key]/settings/webhooks/page.tsx`: Webhooks
- [x] `p/[key]/settings/security/page.tsx`: Security

## `(app)/admin/`

- [x] `admin/users/page.tsx`: Users
- [x] `admin/groups/page.tsx`: Groups
- [x] `admin/audit/page.tsx`: Audit log

## `(app)/admin/imports/`

- [x] `admin/imports/page.tsx`: Imports
- [x] `admin/imports/jira/page.tsx`: Jira import config
- [x] `admin/imports/confluence/page.tsx`: Confluence mapping config

## `(app)/dev/`

- [ ] `dev/ui/page.tsx`: Design system gallery
