import { createWorklog, deleteWorklog, listWorklogs, updateWorklog } from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const dateInput = z.string().min(1).max(40);

function serializeWorklog(row: Awaited<ReturnType<typeof listWorklogs>>["items"][number]) {
  return {
    ...row,
    startedAt: row.startedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const worklogsRouter = router({
  list: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const result = await listWorklogs(ctx.db, {
        issueId: input.issueId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
      return {
        totalSeconds: result.totalSeconds,
        items: result.items.map(serializeWorklog),
      };
    }),

  create: protectedProcedure
    .input(
      z.object({
        issueId: z.string().uuid(),
        startedAt: dateInput.optional(),
        timeSpentSeconds: z.number().int().min(60).max(86_400),
        comment: z.string().max(2_000).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const created = await ctx.db.transaction((tx) =>
        createWorklog(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeWorklog(created);
    }),

  update: protectedProcedure
    .input(
      z.object({
        worklogId: z.string().uuid(),
        startedAt: dateInput.optional(),
        timeSpentSeconds: z.number().int().min(60).max(86_400).optional(),
        comment: z.string().max(2_000).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        updateWorklog(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  delete: protectedProcedure
    .input(z.object({ worklogId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        deleteWorklog(tx, {
          worklogId: input.worklogId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),
});
