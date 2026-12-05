import { deleteBoardView, listBoardViews, saveBoardView } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const swimlane = z.enum(["none", "assignee", "priority", "epic"]);

export const boardViewsRouter = router({
  list: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listBoardViews(ctx.db, {
        projectId: input.projectId,
        userId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  save: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(60),
        swimlane,
        hiddenStatusIds: z.array(z.string().uuid()).max(100),
        shared: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        saveBoardView(tx, {
          ...input,
          userId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  delete: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), viewId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        deleteBoardView(tx, {
          ...input,
          userId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),
});
