import { publicProcedure, router } from "../trpc";
import { authRouter } from "./auth";
import { filtersRouter } from "./filters";
import { issuesRouter } from "./issues";
import { projectsRouter } from "./projects";
import { sprintsRouter } from "./sprints";
import { workflowsRouter } from "./workflows";

export const appRouter = router({
  auth: authRouter,
  filters: filtersRouter,
  issues: issuesRouter,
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
