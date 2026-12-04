import { publicProcedure, router } from "../trpc";
import { adminRouter } from "./admin";
import { apiTokensRouter } from "./api-tokens";
import { attachmentsRouter } from "./attachments";
import { authRouter } from "./auth";
import { automationRouter } from "./automation";
import { commentsRouter } from "./comments";
import { filtersRouter } from "./filters";
import { groupsRouter } from "./groups";
import { importsRouter } from "./imports";
import { issuesRouter } from "./issues";
import { notificationsRouter } from "./notifications";
import { pagesRouter } from "./pages";
import { permissionsRouter } from "./permissions";
import { projectsRouter } from "./projects";
import { searchRouter } from "./search";
import { spacesRouter } from "./spaces";
import { sprintsRouter } from "./sprints";
import { workflowsRouter } from "./workflows";
import { worklogsRouter } from "./worklogs";

export const appRouter = router({
  attachments: attachmentsRouter,
  auth: authRouter,
  automation: automationRouter,
  comments: commentsRouter,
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
  search: searchRouter,
  spaces: spacesRouter,
  sprints: sprintsRouter,
  workflows: workflowsRouter,
  worklogs: worklogsRouter,
  system: router({
    health: publicProcedure.query(() => ({
      status: "ok" as const,
      timestamp: new Date().toISOString(),
    })),
  }),
});

export type AppRouter = typeof appRouter;
