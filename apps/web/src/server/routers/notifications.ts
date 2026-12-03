import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadNotificationCount,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const notificationsRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        unreadOnly: z.boolean().optional(),
        limit: z.number().int().min(1).max(100).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const rows = await listNotifications(ctx.db, {
        userId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
        unreadOnly: input.unreadOnly,
        limit: input.limit,
      });

      return rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        readAt: row.readAt?.toISOString() ?? null,
      }));
    }),

  unreadCount: protectedProcedure.query(async ({ ctx }) => {
    return unreadNotificationCount(ctx.db, ctx.auth.user.id, ctx.auth.user.isAdmin);
  }),

  markRead: protectedProcedure
    .input(z.object({ notificationId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        markNotificationRead(tx, {
          notificationId: input.notificationId,
          userId: ctx.auth.user.id,
        }),
      );
      return { ok: true as const };
    }),

  markAllRead: protectedProcedure.mutation(async ({ ctx }) => {
    const count = await ctx.db.transaction((tx) => markAllNotificationsRead(tx, ctx.auth.user.id));
    return { count };
  }),
});
