import {
  AppError,
  addProjectMember,
  archiveProjectField,
  archiveProjectIssueType,
  createComponent,
  createLabel,
  createProject,
  createProjectField,
  createProjectIssueType,
  createVersion,
  deleteComponent,
  deleteLabel,
  deleteVersion,
  getReleaseHub,
  getTimeReport,
  getUserByEmail,
  listProjectComponents,
  listProjectFields,
  listProjectIssueTypes,
  listProjectLabels,
  listProjectMembers,
  listProjectSprints,
  listProjectStatuses,
  listProjects,
  listProjectVersions,
  releaseVersion,
  removeProjectMember,
  reorderProjectFields,
  updateComponent,
  updateLabel,
  updateProjectBoard,
  updateProjectField,
  updateProjectIssueType,
  updateProjectMember,
  updateVersion,
  WORKFLOW_TEMPLATE_LIST,
} from "@app/core";
import type { ProjectField, ProjectIssueType } from "@app/db";
import { z } from "zod";
import { requireProjectView } from "../access";
import { protectedProcedure, publicProcedure, router } from "../trpc";

function serializeIssueType(type: ProjectIssueType) {
  return {
    ...type,
    archivedAt: type.archivedAt?.toISOString() ?? null,
    createdAt: type.createdAt.toISOString(),
  };
}

function serializeField(field: ProjectField) {
  return {
    ...field,
    archivedAt: field.archivedAt?.toISOString() ?? null,
    createdAt: field.createdAt.toISOString(),
  };
}

const createProjectInput = z.object({
  name: z.string().trim().min(1).max(120),
  key: z.string().trim().min(2).max(10),
  workflow: z.enum(["simple", "dev", "bug_triage"]).default("simple"),
  access: z.enum(["private", "view", "edit"]).default("edit"),
});

export const projectsRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    if (!ctx.auth) {
      return [];
    }

    const rows = await listProjects(ctx.db, {
      userId: ctx.auth.user.id,
      isInstanceAdmin: ctx.auth.user.isAdmin,
      includeStats: false,
    });

    return rows.map((project) => ({
      id: project.id,
      key: project.key,
      name: project.name,
      description: project.description,
      defaultRole: project.defaultRole,
      membershipRole: project.membershipRole,
      archivedAt: project.archivedAt?.toISOString() ?? null,
      createdAt: project.createdAt.toISOString(),
    }));
  }),

  templates: publicProcedure.query(() => WORKFLOW_TEMPLATE_LIST),

  statuses: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const project = await requireProjectView(ctx, input.projectId);
      return {
        project: {
          id: project.project.id,
          key: project.project.key,
          name: project.project.name,
          description: project.project.description,
          defaultRole: project.project.defaultRole,
        },
        statuses: await listProjectStatuses(ctx.db, input.projectId),
      };
    }),

  labels: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listProjectLabels(ctx.db, input.projectId);
    }),

  createLabel: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(40),
        color: z.string().max(32).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createLabel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  updateLabel: protectedProcedure
    .input(
      z.object({
        labelId: z.string().uuid(),
        name: z.string().trim().min(1).max(40).optional(),
        color: z.string().max(32).nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateLabel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  deleteLabel: protectedProcedure
    .input(z.object({ labelId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        deleteLabel(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  components: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listProjectComponents(ctx.db, input.projectId);
    }),

  createComponent: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        description: z.string().max(500).nullable().optional(),
        leadId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createComponent(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  updateComponent: protectedProcedure
    .input(
      z.object({
        componentId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        description: z.string().max(500).nullable().optional(),
        leadId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateComponent(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  deleteComponent: protectedProcedure
    .input(z.object({ componentId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        deleteComponent(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  timeReport: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      getTimeReport(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  releaseHub: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) =>
      getReleaseHub(ctx.db, {
        projectId: input.projectId,
        actorId: ctx.auth.user.id,
        instanceAdmin: ctx.auth.user.isAdmin,
      }),
    ),

  release: protectedProcedure
    .input(z.object({ versionId: z.string().uuid(), released: z.boolean() }))
    .mutation(async ({ ctx, input }) =>
      ctx.db.transaction((tx) =>
        releaseVersion(tx, {
          versionId: input.versionId,
          released: input.released,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      ),
    ),

  versions: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listProjectVersions(ctx.db, input.projectId);
    }),

  createVersion: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        name: z.string().trim().min(1).max(80),
        description: z.string().max(500).nullable().optional(),
        releaseDate: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .nullable()
          .optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        createVersion(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  updateVersion: protectedProcedure
    .input(
      z.object({
        versionId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        description: z.string().max(500).nullable().optional(),
        releaseDate: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/)
          .nullable()
          .optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateVersion(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  releaseVersion: protectedProcedure
    .input(z.object({ versionId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        releaseVersion(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  deleteVersion: protectedProcedure
    .input(z.object({ versionId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        deleteVersion(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  members: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      return listProjectMembers(ctx.db, input.projectId);
    }),

  addMember: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        email: z.string().trim().email().max(320),
        role: z.enum(["viewer", "editor", "admin"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const user = await getUserByEmail(ctx.db, input.email);
      if (user?.status !== "active" || user.isPlaceholder) {
        throw new AppError("NOT_FOUND", "User not found");
      }

      return ctx.db.transaction((tx) =>
        addProjectMember(tx, {
          projectId: input.projectId,
          userId: user.id,
          role: input.role,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  updateMember: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        userId: z.string().uuid(),
        role: z.enum(["viewer", "editor", "admin"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        updateProjectMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  removeMember: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction((tx) =>
        removeProjectMember(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
    }),

  sprints: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      const rows = await listProjectSprints(ctx.db, input.projectId);
      return rows.map((sprint) => ({
        ...sprint,
        startedAt: sprint.startedAt?.toISOString() ?? null,
        closedAt: sprint.closedAt?.toISOString() ?? null,
      }));
    }),

  issueTypes: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      const rows = await listProjectIssueTypes(ctx.db, input.projectId, {
        includeArchived: true,
      });
      return rows.map(serializeIssueType);
    }),

  createIssueType: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        key: z.string().trim().min(2).max(20),
        name: z.string().trim().min(1).max(60),
        baseType: z.enum(["epic", "story", "task", "bug", "subtask"]),
        icon: z.string().trim().max(32).optional(),
        color: z.string().trim().max(32).nullable().optional(),
        isDefault: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const created = await ctx.db.transaction((tx) =>
        createProjectIssueType(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeIssueType(created);
    }),

  updateIssueType: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        issueTypeId: z.string().uuid(),
        name: z.string().trim().min(1).max(60).optional(),
        icon: z.string().trim().max(32).optional(),
        color: z.string().trim().max(32).nullable().optional(),
        position: z.number().int().min(0).optional(),
        isDefault: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const updated = await ctx.db.transaction((tx) =>
        updateProjectIssueType(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeIssueType(updated);
    }),

  archiveIssueType: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        issueTypeId: z.string().uuid(),
        replacementTypeId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const archived = await ctx.db.transaction((tx) =>
        archiveProjectIssueType(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeIssueType(archived);
    }),

  fields: protectedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireProjectView(ctx, input.projectId);
      const rows = await listProjectFields(ctx.db, input.projectId, { includeArchived: true });
      return rows.map(serializeField);
    }),

  createField: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        key: z.string().trim().min(2).max(40),
        name: z.string().trim().min(1).max(80),
        type: z.enum([
          "text",
          "textarea",
          "number",
          "select",
          "multi_select",
          "date",
          "checkbox",
          "user",
          "url",
        ]),
        config: z.record(z.string(), z.unknown()).optional(),
        required: z.boolean().optional(),
        position: z.number().int().min(0).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const created = await ctx.db.transaction((tx) =>
        createProjectField(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeField(created);
    }),

  updateField: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        fieldId: z.string().uuid(),
        name: z.string().trim().min(1).max(80).optional(),
        config: z.record(z.string(), z.unknown()).optional(),
        required: z.boolean().optional(),
        position: z.number().int().min(0).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const updated = await ctx.db.transaction((tx) =>
        updateProjectField(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeField(updated);
    }),

  archiveField: protectedProcedure
    .input(z.object({ projectId: z.string().uuid(), fieldId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const archived = await ctx.db.transaction((tx) =>
        archiveProjectField(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return serializeField(archived);
    }),

  reorderFields: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        fieldIds: z.array(z.string().uuid()).min(1).max(100),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.transaction((tx) =>
        reorderProjectFields(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { ok: true as const };
    }),

  updateBoard: protectedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        swimlane: z.enum(["none", "assignee", "priority", "epic"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const updated = await ctx.db.transaction((tx) =>
        updateProjectBoard(tx, {
          ...input,
          actorId: ctx.auth.user.id,
          instanceAdmin: ctx.auth.user.isAdmin,
        }),
      );
      return { boardSwimlane: updated.boardSwimlane };
    }),

  create: protectedProcedure.input(createProjectInput).mutation(async ({ ctx, input }) => {
    const created = await ctx.db.transaction((tx) =>
      createProject(tx, {
        name: input.name,
        key: input.key,
        workflow: input.workflow,
        access: input.access,
        creatorId: ctx.auth.user.id,
      }),
    );

    return {
      id: created.project.id,
      key: created.project.key,
      name: created.project.name,
      statuses: created.statuses.map((status) => ({
        id: status.id,
        name: status.name,
        category: status.category,
        position: status.position,
        isInitial: status.isInitial,
      })),
    };
  }),
});
