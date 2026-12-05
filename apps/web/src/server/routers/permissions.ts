import {
  addSecurityLevelMember,
  createSecurityLevel,
  deleteSecurityLevel,
  getPermissionScheme,
  listSecurityLevels,
  removeSecurityLevelMember,
  setDefaultSecurityLevel,
  updatePermissionScheme,
  updateSecurityLevel,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const role = z.enum(["viewer", "editor", "admin"]);
const scheme = z.record(z.string(), z.array(role));

export const permissionsRouter = router({
  getScheme: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      getPermissionScheme(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  updateScheme: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), scheme }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        updatePermissionScheme(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  levels: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listSecurityLevels(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  createLevel: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        description: z.string().max(500).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        createSecurityLevel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  updateLevel: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        levelId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        description: z.string().max(500).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        updateSecurityLevel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  deleteLevel: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), levelId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        deleteSecurityLevel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  addLevelMember: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        levelId: z.string().uuid(),
        userId: z.string().uuid().nullable().optional(),
        groupId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        addSecurityLevelMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  setDefaultLevel: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), levelId: z.string().uuid().nullable() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        setDefaultSecurityLevel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  removeLevelMember: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        levelId: z.string().uuid(),
        memberId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        removeSecurityLevelMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),
});
