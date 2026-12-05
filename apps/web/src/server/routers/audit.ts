import { listAuditEvents } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const auditRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        limit: z.number().int().min(1).max(200).optional(),
        action: z.string().max(80).optional(),
        resourceType: z.string().max(80).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      if (!ctx.auth.user.isAdmin) {
        return [];
      }
      return listAuditEvents(ctx.db, input);
    }),
});
