import {
  addProjectRoleMember,
  createProjectRole,
  deleteProjectRole,
  listProjectRoles,
  removeProjectRoleMember,
  updateProjectRole,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const role = z.enum(["viewer", "editor", "admin"]);

export const rolesRouter = router({
  list: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listProjectRoles(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  create: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(60),
        baseRole: role,
        extraPermissions: z.array(z.string()).max(30),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        createProjectRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  update: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        roleId: z.string().uuid(),
        name: z.string().trim().min(1).max(60).optional(),
        baseRole: role.optional(),
        extraPermissions: z.array(z.string()).max(30).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        updateProjectRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  delete: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), roleId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        deleteProjectRole(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  addMember: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        roleId: z.string().uuid(),
        email: z.string().email(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        addProjectRoleMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  removeMember: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        roleId: z.string().uuid(),
        userId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        removeProjectRoleMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),
});
