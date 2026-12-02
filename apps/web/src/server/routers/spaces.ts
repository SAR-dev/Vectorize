import {
  addSpaceMember,
  can,
  createSpace,
  getSpaceByKey,
  listSpaceMembers,
  listSpaces,
  removeSpaceMember,
  resolveSpaceContext,
  setSpaceArchived,
  setSpaceHomePage,
  updateSpace,
  updateSpaceMember,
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
        canManage: can(context.access, "manage_access"),
        canCreate: can(context.access, "create_content"),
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

  update: protectedProcedure
    .input(
      z.object({
        spaceId: z.string().uuid(),
        name: z.string().trim().min(1).max(120).optional(),
        description: z.string().max(2000).nullable().optional(),
        defaultRole: z.enum(["viewer", "editor", "admin"]).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateSpace(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  archive: protectedProcedure
    .input(z.object({ spaceId: z.string().uuid(), archived: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        setSpaceArchived(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  setHomePage: protectedProcedure
    .input(z.object({ spaceId: z.string().uuid(), pageId: z.string().uuid().nullable() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        setSpaceHomePage(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  addMember: protectedProcedure
    .input(
      z.object({
        spaceId: z.string().uuid(),
        userId: z.string().uuid(),
        role: z.enum(["viewer", "editor", "admin"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        addSpaceMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  updateMember: protectedProcedure
    .input(
      z.object({
        spaceId: z.string().uuid(),
        userId: z.string().uuid(),
        role: z.enum(["viewer", "editor", "admin"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateSpaceMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  removeMember: protectedProcedure
    .input(z.object({ spaceId: z.string().uuid(), userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        removeSpaceMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),
});
