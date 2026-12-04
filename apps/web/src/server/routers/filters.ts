import {
  createSavedFilter,
  deleteSavedFilter,
  listFilterSubscriptions,
  listSavedFilters,
  setFilterSubscription,
  updateSavedFilter,
} from "@app/core";
import { z } from "zod";
import { requireProjectView } from "../access";
import { protectedProcedure, router } from "../trpc";

export const filtersRouter = router({
  list: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listSavedFilters(ctx.db, {
        ownerId: ctx.auth.user.id,
        projectId: input.projectId,
      });
    }),

  create: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        query: z.string().max(2000),
        view: z.enum(["list", "board", "backlog", "timeline"]).default("list"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return ctx.db.transaction((tx) =>
        createSavedFilter(tx, {
          ownerId: ctx.auth.user.id,
          projectId: input.projectId,
          name: input.name,
          query: input.query,
          view: input.view,
        }),
      );
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        shared: z.boolean().optional(),
        pinned: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateSavedFilter(tx, {
          ...input,
          ownerId: ctx.auth.user.id,
        }),
      );
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        deleteSavedFilter(tx, { id: input.id, ownerId: ctx.auth.user.id }),
      );
      return { ok: true as const };
    }),

  subscriptions: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listFilterSubscriptions(ctx.db, {
        userId: ctx.auth.user.id,
        projectId: input.projectId,
      });
    }),

  subscribe: protectedProcedure
    .input(
      z.object({
        filterId: z.string().uuid(),
        cadence: z.enum(["off", "daily", "weekly"]),
        deliveryHour: z.number().int().min(0).max(23).optional(),
        deliveryWeekday: z.number().int().min(0).max(6).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        setFilterSubscription(tx, {
          filterId: input.filterId,
          userId: ctx.auth.user.id,
          cadence: input.cadence,
          deliveryHour: input.deliveryHour,
          deliveryWeekday: input.deliveryWeekday,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),
});
