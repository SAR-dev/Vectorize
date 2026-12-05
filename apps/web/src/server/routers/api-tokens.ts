import { createApiToken, listApiTokens, revokeApiToken } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const apiTokensRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => listApiTokens(ctx.db, ctx.auth.user.id)),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(80),
        scope: z.enum(["read", "read_write"]).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        createApiToken(tx, { userId: ctx.auth.user.id, name: input.name }),
      ),
    ),

  revoke: protectedProcedure
    .input(z.object({ tokenId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        revokeApiToken(tx, { userId: ctx.auth.user.id, tokenId: input.tokenId }),
      ),
    ),
});
