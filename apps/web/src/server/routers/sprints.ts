import { completeSprint, createSprint, deleteSprint, startSprint, updateSprint } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const sprintsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        goal: z.string().max(2000).nullable().optional(),
        startDate: isoDate.nullable().optional(),
        endDate: isoDate.nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createSprint(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  update: protectedProcedure
    .input(
      z.object({
        sprintId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        goal: z.string().max(2000).nullable().optional(),
        startDate: isoDate.nullable().optional(),
        endDate: isoDate.nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateSprint(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  start: protectedProcedure
    .input(
      z.object({
        sprintId: z.string().uuid(),
        goal: z.string().max(2000).nullable().optional(),
        startDate: isoDate.nullable().optional(),
        endDate: isoDate.nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        startSprint(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  complete: protectedProcedure
    .input(
      z.object({
        sprintId: z.string().uuid(),
        destination: z.enum(["backlog", "next", "new"]),
        newSprintName: z.string().trim().max(80).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.transaction((tx) =>
        completeSprint(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );

      return {
        ...result,
        sprint: result.sprint
          ? {
              ...result.sprint,
              startedAt: result.sprint.startedAt?.toISOString() ?? null,
              closedAt: result.sprint.closedAt?.toISOString() ?? null,
            }
          : null,
      };
    }),

  delete: protectedProcedure
    .input(z.object({ sprintId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        deleteSprint(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),
});
