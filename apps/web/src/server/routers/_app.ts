import { publicProcedure, router } from "../trpc";
import { authRouter } from "./auth";
import { projectsRouter } from "./projects";

export const appRouter = router({
  auth: authRouter,
  projects: projectsRouter,
  system: router({
    health: publicProcedure.query(() => ({
      status: "ok" as const,
      timestamp: new Date().toISOString(),
    })),
  }),
});

export type AppRouter = typeof appRouter;
