import {
  createComment,
  deleteComment,
  getWatchState,
  listComments,
  unwatchIssue,
  updateComment,
  watchIssue,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

export const commentsRouter = router({
  list: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const rows = await listComments(ctx.db, {
        issueId: input.issueId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        deletedAt: row.deletedAt?.toISOString() ?? null,
      }));
    }),

  create: protectedProcedure
    .input(
      z.object({
        issueId: z.string().uuid(),
        bodyText: z.string().trim().min(1).max(10_000),
        body: z.record(z.string(), z.unknown()).nullable().optional(),
        parentCommentId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createComment(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  update: protectedProcedure
    .input(
      z.object({
        commentId: z.string().uuid(),
        bodyText: z.string().trim().min(1).max(10_000),
        body: z.record(z.string(), z.unknown()).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateComment(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  delete: protectedProcedure
    .input(z.object({ commentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        deleteComment(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  watch: protectedProcedure
    .input(z.object({ issueId: z.string().uuid(), watching: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        (input.watching ? watchIssue : unwatchIssue)(tx, {
          issueId: input.issueId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { watching: input.watching };
    }),

  watchState: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return getWatchState(ctx.db, {
        issueId: input.issueId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),
});
