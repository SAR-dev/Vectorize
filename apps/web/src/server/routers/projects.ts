import { createProject, listProjects, WORKFLOW_TEMPLATE_LIST } from "@app/core";
import { z } from "zod";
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
