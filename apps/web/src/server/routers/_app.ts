import { publicProcedure, router } from "../trpc";
import { adminRouter } from "./admin";
import { apiTokensRouter } from "./api-tokens";
import { attachmentsRouter } from "./attachments";
import { auditRouter } from "./audit";
import { authRouter } from "./auth";
import { automationRouter } from "./automation";
import { boardViewsRouter } from "./board-views";
import { commentsRouter } from "./comments";
import { dashboardRouter } from "./dashboard";
import { filtersRouter } from "./filters";
import { groupsRouter } from "./groups";
import { importsRouter } from "./imports";
import { issuesRouter } from "./issues";
import { notificationsRouter } from "./notifications";
import { pagesRouter } from "./pages";
import { permissionsRouter } from "./permissions";
import { projectsRouter } from "./projects";
import { rolesRouter } from "./roles";
import { searchRouter } from "./search";
import { spacesRouter } from "./spaces";
import { sprintsRouter } from "./sprints";
import { webhooksRouter } from "./webhooks";
import { workflowsRouter } from "./workflows";
import { worklogsRouter } from "./worklogs";

export const appRouter = router({
  attachments: attachmentsRouter,
  audit: auditRouter,
  auth: authRouter,
  automation: automationRouter,
  boardViews: boardViewsRouter,
  comments: commentsRouter,
  dashboard: dashboardRouter,
  filters: filtersRouter,
  groups: groupsRouter,
  admin: adminRouter,
  apiTokens: apiTokensRouter,
  imports: importsRouter,
  issues: issuesRouter,
  notifications: notificationsRouter,
  pages: pagesRouter,
  permissions: permissionsRouter,
  projects: projectsRouter,
  roles: rolesRouter,
  search: searchRouter,
  spaces: spacesRouter,
  sprints: sprintsRouter,
  workflows: workflowsRouter,
  webhooks: webhooksRouter,
  worklogs: worklogsRouter,
  system: router({
    health: publicProcedure.query(() => ({
      status: "ok" as const,
      timestamp: new Date().toISOString(),
    })),
  }),
});

export type AppRouter = typeof appRouter;
