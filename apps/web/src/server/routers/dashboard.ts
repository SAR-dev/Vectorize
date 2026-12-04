import {
  createDashboardWidget,
  DASHBOARD_WIDGET_TYPES,
  deleteDashboardWidget,
  getDashboardData,
  listDashboardWidgets,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const widgetType = z.enum(DASHBOARD_WIDGET_TYPES);

export const dashboardRouter = router({
  widgets: protectedProcedure.query(async ({ ctx }) =>
    listDashboardWidgets(ctx.db, ctx.auth.user.id),
  ),

  data: protectedProcedure.query(async ({ ctx }) =>
    getDashboardData(ctx.db, {
      userId: ctx.auth.user.id,
      instanceAdmin: ctx.auth.user.isAdmin,
    }),
  ),

  create: protectedProcedure
    .input(
      z.object({
        type: widgetType,
        title: z.string().trim().min(1).max(80),
        projectId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        createDashboardWidget(tx, {
          ...input,
          userId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  delete: protectedProcedure
    .input(z.object({ widgetId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        deleteDashboardWidget(tx, {
          ...input,
          userId: ctx.auth.user.id,
        }),
      ),
    ),
});
