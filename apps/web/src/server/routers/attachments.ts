import { getIssueDetail, listAttachments } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const attachmentsRouter = router({
  list: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await getIssueDetail(ctx.db, {
        issueId: input.issueId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
      return listAttachments(ctx.db, input.issueId);
    }),
});
