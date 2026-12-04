import {
  AppError,
  addProjectMember,
  createComponent,
  createLabel,
  createProject,
  createVersion,
  deleteComponent,
  deleteLabel,
  deleteVersion,
  getUserByEmail,
  listProjectComponents,
  listProjectLabels,
  listProjectMembers,
  listProjectSprints,
  listProjectStatuses,
  listProjects,
  listProjectVersions,
  releaseVersion,
  removeProjectMember,
  updateComponent,
  updateLabel,
  updateProjectMember,
  updateVersion,
  WORKFLOW_TEMPLATE_LIST,
} from "@app/core";
import { z } from "zod";
import { requireProjectView } from "../access";
import { protectedProcedure, publicProcedure, router } from "../trpc";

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
