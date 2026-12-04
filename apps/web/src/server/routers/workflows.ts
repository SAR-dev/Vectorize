import {
  createStatus,
  deleteStatus,
  listWorkflow,
  setInitialStatus,
  setTransition,
  updateStatus,
} from "@app/core";
import { z } from "zod";
import { requireProjectView } from "../access";
import { protectedProcedure, router } from "../trpc";

const category = z.enum(["todo", "in_progress", "done"]);
const rules = z.object({
  requireAssignee: z.boolean().optional(),
  requireComment: z.boolean().optional(),
});

export const workflowsRouter = router({
  get: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listWorkflow(ctx.db, input.projectId);
    }),

  createStatus: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(40),
        category,
        color: z.string().max(32).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createStatus(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        statusId: z.string().uuid(),
        name: z.string().trim().min(1).max(40).optional(),
        category: category.optional(),
        color: z.string().max(32).nullable().optional(),
        wipLimit: z.number().int().min(1).max(999).nullable().optional(),
        boardHidden: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateStatus(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  deleteStatus: protectedProcedure
    .input(
      z.object({
        statusId: z.string().uuid(),
        replacementStatusId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        deleteStatus(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  setInitial: protectedProcedure
    .input(z.object({ statusId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        setInitialStatus(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  setTransition: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        fromStatusId: z.string().uuid().nullable(),
        toStatusId: z.string().uuid(),
        enabled: z.boolean(),
        rules: rules.optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        setTransition(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),
});
