import {
  createPage,
  createPageComment,
  deletePage,
  deletePageComment,
  exportPageMarkdown,
  getPage,
  listDeletedPages,
  listPageAttachments,
  listPageBacklinks,
  listPageComments,
  listPages,
  listPageVersions,
  movePage,
  pageWatchState,
  permanentlyDeletePage,
  restorePage,
  restorePageVersion,
  setPageCommentResolved,
  snapshotPage,
  updatePage,
  watchPage,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const body = z.record(z.string(), z.unknown()).nullable().optional();

export const pagesRouter = router({
  list: protectedProcedure
    .input(z.object({ spaceId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listPages(ctx.db, {
        spaceId: input.spaceId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  get: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const result = await getPage(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return result.page;
    }),

  create: protectedProcedure
    .input(
      z.object({
        spaceId: z.string().uuid(),
        parentId: z.string().uuid().nullable().optional(),
        title: z.string().trim().min(1).max(200),
        body,
        bodyText: z.string().max(200_000).optional(),
        isTemplate: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createPage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  update: protectedProcedure
    .input(
      z.object({
        pageId: z.string().uuid(),
        version: z.number().int().positive(),
        title: z.string().trim().min(1).max(200).optional(),
        body,
        bodyText: z.string().max(200_000).optional(),
        tags: z.array(z.string().max(40)).max(30).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updatePage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  move: protectedProcedure
    .input(
      z.object({
        pageId: z.string().uuid(),
        parentId: z.string().uuid().nullable(),
        spaceId: z.string().uuid().optional(),
        prevPageId: z.string().uuid().nullable().optional(),
        nextPageId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        movePage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  delete: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        deletePage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  restore: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        restorePage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  deleted: protectedProcedure
    .input(z.object({ spaceId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listDeletedPages(ctx.db, {
        spaceId: input.spaceId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  purge: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        permanentlyDeletePage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  snapshot: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        snapshotPage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  versions: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listPageVersions(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  restoreVersion: protectedProcedure
    .input(z.object({ pageId: z.string().uuid(), version: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        restorePageVersion(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  exportMarkdown: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return exportPageMarkdown(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  watchState: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return pageWatchState(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  watch: protectedProcedure
    .input(z.object({ pageId: z.string().uuid(), watching: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        watchPage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  attachments: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listPageAttachments(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  backlinks: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listPageBacklinks(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  comments: protectedProcedure
    .input(z.object({ pageId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listPageComments(ctx.db, {
        pageId: input.pageId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  comment: protectedProcedure
    .input(
      z.object({
        pageId: z.string().uuid(),
        bodyText: z.string().trim().min(1).max(10_000),
        parentCommentId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createPageComment(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  resolveComment: protectedProcedure
    .input(z.object({ commentId: z.string().uuid(), resolved: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        setPageCommentResolved(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  deleteComment: protectedProcedure
    .input(z.object({ commentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        deletePageComment(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),
});
