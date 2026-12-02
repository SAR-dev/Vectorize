import { publicProcedure, router } from "../trpc";
import { attachmentsRouter } from "./attachments";
import { authRouter } from "./auth";
import { commentsRouter } from "./comments";
import { filtersRouter } from "./filters";
import { issuesRouter } from "./issues";
import { notificationsRouter } from "./notifications";
import { projectsRouter } from "./projects";
import { sprintsRouter } from "./sprints";
import { workflowsRouter } from "./workflows";

export const appRouter = router({
  attachments: attachmentsRouter,
  auth: authRouter,
  comments: commentsRouter,
  filters: filtersRouter,
  issues: issuesRouter,
  notifications: notificationsRouter,
  projects: projectsRouter,
  sprints: sprintsRouter,
  workflows: workflowsRouter,
  system: router({
    health: publicProcedure.query(() => ({
      status: "ok" as const,
      timestamp: new Date().toISOString(),
    })),
  }),
});

export type AppRouter = typeof appRouter;
