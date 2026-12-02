import {
  can,
  createSpace,
  getSpaceByKey,
  listSpaceMembers,
  listSpaces,
  resolveSpaceContext,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const spacesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return listSpaces(ctx.db, {
      userId: ctx.auth.user.id,
      instanceAdmin: ctx.auth.user.isAdmin,
    });
  }),

  get: protectedProcedure
    .input(z.object({ key: z.string().min(2).max(10) }))
    .query(async ({ ctx, input }) => {
      const space = await getSpaceByKey(ctx.db, input.key);
      if (!space) {
        return null;
      }

      const context = await resolveSpaceContext(ctx.db, {
        spaceId: space.id,
        userId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      if (!context || !can(context.access, "view")) {
        return null;
      }

      return {
        ...space,
        members: await listSpaceMembers(ctx.db, space.id),
      };
    }),

  create: protectedProcedure
    .input(
      z.object({
        key: z.string().trim().min(2).max(10),
        name: z.string().trim().min(1).max(120),
        description: z.string().max(2000).nullable().optional(),
        defaultRole: z.enum(["viewer", "editor", "admin"]).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createSpace(tx, {
          ...input,
          creatorId: ctx.auth.user.id,
        }),
      );
    }),
});
