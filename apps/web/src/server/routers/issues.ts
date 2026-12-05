import type { IssueDetail } from "@app/core";
import {
  addIssueLink,
  bulkUpdateIssues,
  createIssue,
  getIssueDetail,
  listAllowedTransitions,
  listDeletedIssues,
  listIssueEvents,
  listIssues,
  listProjectBlocksLinks,
  listTimelineIssues,
  moveIssue,
  permanentlyDeleteIssue,
  removeIssueLink,
  restoreIssue,
  softDeleteIssue,
  transitionIssueInProject,
  updateIssue,
} from "@app/core";
import { z } from "zod";
import { protectedProcedure, router } from "../trpc";

const issueType = z.enum(["epic", "story", "task", "bug", "subtask"]);
const issuePriority = z.enum(["lowest", "low", "medium", "high", "highest"]);
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Invalid calendar date");
const estimateValue = z.union([
  z.number().finite().min(0).max(999_999.99),
  z.string().regex(/^\d{1,6}(\.\d{1,2})?$/, "Invalid estimate"),
]);
const nullableId = z.string().uuid().nullable();
const fieldValuesInput = z
  .array(z.object({ fieldId: z.string().uuid(), value: z.unknown() }))
  .max(100);

const createInput = z.object({
  projectId: z.string().uuid(),
  type: issueType.default("task"),
  issueTypeId: z.string().uuid().nullable().optional(),
  fieldValues: fieldValuesInput.optional(),
  title: z.string().trim().min(1).max(255),
  body: z.record(z.string(), z.unknown()).nullable().optional(),
  bodyText: z.string().max(100_000).optional(),
  statusId: z.string().uuid().optional(),
  assigneeId: nullableId.optional(),
  priority: issuePriority.default("medium"),
  estimate: estimateValue.nullable().optional(),
  remainingEstimate: estimateValue.nullable().optional(),
  startDate: isoDate.nullable().optional(),
  dueDate: isoDate.nullable().optional(),
  parentId: nullableId.optional(),
  sprintId: nullableId.optional(),
  componentId: nullableId.optional(),
  fixVersionId: nullableId.optional(),
  affectsVersionId: nullableId.optional(),
  labelIds: z.array(z.string().uuid()).max(20).optional(),
});

const updateInput = z.object({
  issueId: z.string().uuid(),
  version: z.number().int().positive(),
  title: z.string().trim().min(1).max(255).optional(),
  body: z.record(z.string(), z.unknown()).nullable().optional(),
  bodyText: z.string().max(100_000).optional(),
  type: issueType.optional(),
  issueTypeId: z.string().uuid().nullable().optional(),
  fieldValues: fieldValuesInput.optional(),
  assigneeId: nullableId.optional(),
  priority: issuePriority.optional(),
  estimate: estimateValue.nullable().optional(),
  startDate: isoDate.nullable().optional(),
  dueDate: isoDate.nullable().optional(),
  parentId: nullableId.optional(),
  sprintId: nullableId.optional(),
  componentId: nullableId.optional(),
  fixVersionId: nullableId.optional(),
  affectsVersionId: nullableId.optional(),
  securityLevelId: nullableId.optional(),
  labelIds: z.array(z.string().uuid()).max(20).optional(),
});

function serializeDetail(detail: IssueDetail) {
  return {
    ...detail,
    resolvedAt: detail.resolvedAt?.toISOString() ?? null,
    createdAt: detail.createdAt.toISOString(),
    updatedAt: detail.updatedAt.toISOString(),
    fieldValues: detail.fieldValues.map((entry) => ({
      ...entry,
      field: {
        ...entry.field,
        archivedAt: entry.field.archivedAt?.toISOString() ?? null,
        createdAt: entry.field.createdAt.toISOString(),
      },
    })),
  };
}

export const issuesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        query: z.string().max(2000).optional(),
        limit: z.number().int().min(1).max(100).optional(),
        order: z.enum(["updated", "rank"]).optional(),
        sort: z
          .enum(["updated", "created", "key", "priority", "due", "title", "status"])
          .optional(),
        direction: z.enum(["asc", "desc"]).optional(),
        cursor: z
          .discriminatedUnion("kind", [
            z.object({
              kind: z.literal("updated"),
              updatedAt: z.string().datetime(),
              id: z.string().uuid(),
            }),
            z.object({
              kind: z.literal("rank"),
              rank: z.string().max(100),
              id: z.string().uuid(),
            }),
          ])
          .nullable()
          .optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const result = await listIssues(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
        query: input.query,
        limit: input.limit,
        order: input.order,
        sort: input.sort,
        direction: input.direction,
        cursor:
          input.cursor?.kind === "updated"
            ? { kind: "updated", updatedAt: new Date(input.cursor.updatedAt), id: input.cursor.id }
            : input.cursor?.kind === "rank"
              ? { kind: "rank", rank: input.cursor.rank, id: input.cursor.id }
              : null,
      });

      return {
        items: result.items.map((item) => ({
          ...item,
          updatedAt: item.updatedAt.toISOString(),
        })),
        nextCursor:
          result.nextCursor?.kind === "updated"
            ? {
                kind: "updated" as const,
                updatedAt: result.nextCursor.updatedAt.toISOString(),
                id: result.nextCursor.id,
              }
            : result.nextCursor,
      };
    }),

  get: protectedProcedure
    .input(
      z
        .object({ issueId: z.string().uuid().optional(), issueKey: z.string().max(50).optional() })
        .refine((value) => value.issueId || value.issueKey, "Provide an issue id or key"),
    )
    .query(async ({ ctx, input }) => {
      const detail = await getIssueDetail(ctx.db, {
        issueId: input.issueId,
        issueKey: input.issueKey,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return serializeDetail(detail);
    }),

  timeline: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const items = await listTimelineIssues(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return items.map((item) => ({
        ...item,
        updatedAt: item.updatedAt.toISOString(),
      }));
    }),

  timelineLinks: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      return listProjectBlocksLinks(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });
    }),

  transitions: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const detail = await getIssueDetail(ctx.db, {
        issueId: input.issueId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return listAllowedTransitions(ctx.db, {
        projectId: detail.project.id,
        fromStatusId: detail.status.id,
      });
    }),

  create: protectedProcedure.input(createInput).mutation(async ({ ctx, input }) => {
    return ctx.db.transaction((tx) =>
      createIssue(tx, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
        type: input.type,
        issueTypeId: input.issueTypeId,
        fieldValues: input.fieldValues,
        title: input.title,
        body: input.body,
        bodyText: input.bodyText,
        statusId: input.statusId,
        assigneeId: input.assigneeId,
        priority: input.priority,
        estimate: input.estimate,
        startDate: input.startDate,
        dueDate: input.dueDate,
        parentId: input.parentId,
        sprintId: input.sprintId,
        componentId: input.componentId,
        fixVersionId: input.fixVersionId,
        affectsVersionId: input.affectsVersionId,
        labelIds: input.labelIds,
      }),
    );
  }),

  update: protectedProcedure.input(updateInput).mutation(async ({ ctx, input }) => {
    const { issueId, version, ...patch } = input;
    const updated = await ctx.db.transaction((tx) =>
      updateIssue(tx, {
        issueId,
        version,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
        ...patch,
      }),
    );

    return {
      version: updated.version,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }),

  transition: protectedProcedure
    .input(
      z.object({
        issueId: z.string().uuid(),
        toStatusId: z.string().uuid(),
        hasComment: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const result = await ctx.db.transaction((tx) =>
        transitionIssueInProject(tx, {
          issueId: input.issueId,
          toStatusId: input.toStatusId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
          hasComment: input.hasComment,
        }),
      );

      return {
        statusId: result.statusId,
        resolvedAt: result.resolvedAt?.toISOString() ?? null,
        version: result.version,
      };
    }),

  bulk: protectedProcedure
    .input(
      z
        .object({
          issueIds: z.array(z.string().uuid()).min(1).max(200),
          statusId: z.string().uuid().optional(),
          assigneeId: z.string().uuid().nullable().optional(),
          priority: issuePriority.optional(),
          sprintId: z.string().uuid().nullable().optional(),
          delete: z.boolean().optional(),
        })
        .refine(
          (value) =>
            Boolean(
              value.statusId ||
                value.assigneeId !== undefined ||
                value.priority ||
                value.sprintId !== undefined ||
                value.delete,
            ),
          "Choose a bulk action",
        ),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        bulkUpdateIssues(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  move: protectedProcedure
    .input(
      z.object({
        issueId: z.string().uuid(),
        toStatusId: z.string().uuid(),
        prevIssueId: z.string().uuid().nullable().optional(),
        nextIssueId: z.string().uuid().nullable().optional(),
        hasComment: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        moveIssue(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  addLink: protectedProcedure
    .input(
      z.object({
        sourceIssueId: z.string().uuid(),
        targetIssueId: z.string().uuid(),
        type: z.enum(["blocks", "relates", "duplicates"]).default("relates"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        addIssueLink(tx, {
          sourceIssueId: input.sourceIssueId,
          targetIssueId: input.targetIssueId,
          type: input.type,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  removeLink: protectedProcedure
    .input(z.object({ linkId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        removeIssueLink(tx, {
          linkId: input.linkId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  events: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const rows = await listIssueEvents(ctx.db, {
        issueId: input.issueId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      }));
    }),

  remove: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        softDeleteIssue(tx, {
          issueId: input.issueId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  deleted: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const rows = await listDeletedIssues(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      });

      return rows.map((row) => ({
        ...row,
        deletedAt: row.deletedAt?.toISOString() ?? null,
      }));
    }),

  restore: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        restoreIssue(tx, {
          issueId: input.issueId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  permanentDelete: protectedProcedure
    .input(z.object({ issueId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        permanentlyDeleteIssue(tx, {
          issueId: input.issueId,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),
});
