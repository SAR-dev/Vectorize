import { AppError, listImportItems, listImportRuns } from "@app/core";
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

  items: protectedProcedure
    .input(
      z.object({ runId: z.string().uuid(), limit: z.number().int().min(1).max(1_000).optional() }),
    )
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return listImportItems(ctx.db, { runId: input.runId, limit: input.limit });
    }),
});
