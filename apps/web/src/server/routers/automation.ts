import {
  createAutomationRule,
  deleteAutomationRule,
  listAutomationRules,
  updateAutomationRule,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const priority = z.enum(["lowest", "low", "medium", "high", "highest"]);

const ruleFields = {
  name: z.string().trim().min(1).max(80),
  enabled: z.boolean().optional(),
  conditionIssueTypeId: z.string().uuid().nullable().optional(),
  conditionPriority: priority.nullable().optional(),
  assignUserId: z.string().uuid().nullable().optional(),
  assignToReporter: z.boolean().optional(),
  setPriority: priority.nullable().optional(),
  setStatusId: z.string().uuid().nullable().optional(),
  notifyUserId: z.string().uuid().nullable().optional(),
};

export const automationRouter = router({
  list: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listAutomationRules(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  create: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), ...ruleFields }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        createAutomationRule(tx, {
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
        ruleId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        enabled: z.boolean().optional(),
        conditionIssueTypeId: z.string().uuid().nullable().optional(),
        conditionPriority: priority.nullable().optional(),
        assignUserId: z.string().uuid().nullable().optional(),
        assignToReporter: z.boolean().optional(),
        setPriority: priority.nullable().optional(),
        setStatusId: z.string().uuid().nullable().optional(),
        notifyUserId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        updateAutomationRule(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  delete: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), ruleId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        deleteAutomationRule(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),
});
