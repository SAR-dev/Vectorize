import {
  createAutomationRule,
  deleteAutomationRule,
  listAutomationConditionOptions,
  listAutomationRules,
  listAutomationRuns,
  previewAutomation,
  updateAutomationRule,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const priority = z.enum(["lowest", "low", "medium", "high", "highest"]);
const trigger = z.enum(["issue_created", "issue_status_changed", "comment_added"]);

const condition = z.discriminatedUnion("type", [
  z.object({ type: z.literal("issue_type"), issueTypeId: z.string().uuid() }),
  z.object({ type: z.literal("priority"), priority }),
  z.object({ type: z.literal("label"), labelId: z.string().uuid() }),
  z.object({ type: z.literal("component"), componentId: z.string().uuid() }),
  z.object({ type: z.literal("sprint"), sprintId: z.string().uuid() }),
  z.object({ type: z.literal("status"), statusId: z.string().uuid() }),
  z.object({
    type: z.literal("field"),
    fieldId: z.string().uuid(),
    value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())]),
  }),
]);

const conditions = z.object({
  mode: z.enum(["all", "any"]),
  items: z.array(condition).max(20),
});

const ruleFields = {
  name: z.string().trim().min(1).max(80),
  enabled: z.boolean().optional(),
  trigger: trigger.optional(),
  conditions: conditions.optional(),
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

  runs: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        limit: z.number().int().min(1).max(100).optional(),
      }),
    )
    .query(async ({ ctx, input }) =>
      listAutomationRuns(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
        limit: input.limit,
      }),
    ),

  conditionOptions: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      listAutomationConditionOptions(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  preview: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        issueId: z.string().uuid(),
        trigger,
      }),
    )
    .query(async ({ ctx, input }) =>
      previewAutomation(ctx.db, {
        ...input,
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
        trigger: trigger.optional(),
        conditions: conditions.optional(),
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
