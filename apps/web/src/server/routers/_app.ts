import { publicProcedure, router } from "../trpc";
import { adminRouter } from "./admin";
import { attachmentsRouter } from "./attachments";
import { authRouter } from "./auth";
import { commentsRouter } from "./comments";
import { filtersRouter } from "./filters";
import { importsRouter } from "./imports";
import { issuesRouter } from "./issues";
import { notificationsRouter } from "./notifications";
import { pagesRouter } from "./pages";
import { projectsRouter } from "./projects";
import { searchRouter } from "./search";
import { spacesRouter } from "./spaces";
import { sprintsRouter } from "./sprints";
import { workflowsRouter } from "./workflows";
import { worklogsRouter } from "./worklogs";

export const appRouter = router({
  attachments: attachmentsRouter,
  auth: authRouter,
  comments: commentsRouter,
  filters: filtersRouter,
  admin: adminRouter,
  imports: importsRouter,
  issues: issuesRouter,
  notifications: notificationsRouter,
  pages: pagesRouter,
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
