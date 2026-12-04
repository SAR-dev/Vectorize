import {
  AppError,
  cancelImportRun,
  getImportRun,
  listImportItems,
  listImportRuns,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

function requireAdmin(user: { isAdmin: boolean }) {
  if (!user.isAdmin) {
    throw new AppError("NOT_FOUND", "Not found");
  }
}

export const importsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    requireAdmin(ctx.auth.user);
    return listImportRuns(ctx.db, 25);
  }),

  cancel: protectedProcedure
    .input(z.object({ runId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) => cancelImportRun(tx, input.runId));
    }),

  items: protectedProcedure
    .input(
      z.object({ runId: z.string().uuid(), limit: z.number().int().min(1).max(1_000).optional() }),
    )
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return listImportItems(ctx.db, { runId: input.runId, limit: input.limit });
    }),

  report: protectedProcedure
    .input(
      z.object({
        runId: z.string().uuid(),
        limit: z.number().int().min(1).max(10_000).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      const run = await getImportRun(ctx.db, input.runId);
      if (!run) {
        throw new AppError("NOT_FOUND", "Not found");
      }
      const items = await listImportItems(ctx.db, {
        runId: input.runId,
        limit: input.limit ?? 10_000,
      });
      return { run, items, generatedAt: new Date().toISOString() };
    }),
});
