import { search } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const searchRouter = router({
  run: protectedProcedure
    .input(
      z.object({
        query: z.string().trim().max(300),
        types: z
          .array(z.enum(["issue", "page"]))
          .max(2)
          .optional(),
        projectId: z.string().uuid().nullable().optional(),
        spaceId: z.string().uuid().nullable().optional(),
        assigneeId: z.string().uuid().nullable().optional(),
        updatedAfter: z.string().datetime().nullable().optional(),
        limit: z.number().int().min(1).max(50).optional(),
        offset: z.number().int().min(0).max(1_000).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      return search(ctx.db, {
        ...input,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),
});
