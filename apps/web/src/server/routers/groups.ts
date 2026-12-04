import {
  AppError,
  addGroupMember,
  assignGroupRole,
  assignProjectGroupRole,
  createGroup,
  getGroup,
  listAssignableGroups,
  listGroups,
  listProjectGroupGrants,
  removeGroupMember,
  removeGroupRole,
  removeProjectGroupRole,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

function requireAdmin(user: { isAdmin: boolean }) {
  if (!user.isAdmin) {
    throw new AppError("NOT_FOUND", "Not found");
  }
}

export const groupsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    requireAdmin(ctx.auth.user);
    return listGroups(ctx.db);
  }),

  get: protectedProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return getGroup(ctx.db, input.groupId);
    }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(80),
        description: z.string().max(500).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) =>
        createGroup(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  addMember: protectedProcedure
    .input(z.object({ groupId: z.string().uuid(), email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) =>
        addGroupMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  removeMember: protectedProcedure
    .input(z.object({ groupId: z.string().uuid(), userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) =>
        removeGroupMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  assignRole: protectedProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        resourceType: z.enum(["project", "space"]),
        resourceId: z.string().uuid(),
        role: z.enum(["viewer", "editor", "admin"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) =>
        assignGroupRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  removeRole: protectedProcedure
    .input(z.object({ roleId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      requireAdmin(ctx.auth.user);
      return ctx.db.transaction((tx) =>
        removeGroupRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  assignable: protectedProcedure.query(async ({ ctx }) => listAssignableGroups(ctx.db)),

  projectGrants: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listProjectGroupGrants(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  assignProjectRole: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        groupId: z.string().uuid(),
        role: z.enum(["viewer", "editor", "admin"]),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        assignProjectGroupRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  removeProjectRole: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), grantId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        removeProjectGroupRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),
});
