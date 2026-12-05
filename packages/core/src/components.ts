import { components, type Database, issues, projectVersions, statuses, users } from "@app/db";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

type Executor = Pick<Database, "select">;

async function requireManage(
  executor: Executor,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  const context = await resolveProjectContext(executor, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "manage_workflow");
  return context.project;
}

function isUniqueViolation(error: unknown): boolean {
  const candidate = error as { code?: unknown; cause?: { code?: unknown } } | null;
  return candidate?.code === "23505" || candidate?.cause?.code === "23505";
}

export async function listProjectComponents(db: Database, projectId: string) {
  return db
    .select({
      id: components.id,
      name: components.name,
      description: components.description,
      leadId: components.leadId,
      leadName: users.name,
    })
    .from(components)
    .leftJoin(users, eq(components.leadId, users.id))
    .where(eq(components.projectId, projectId))
    .orderBy(asc(components.name));
}

export async function createComponent(
  tx: Transaction,
  input: {
    projectId: string;
    name: string;
    description?: string | null;
    leadId?: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const project = await requireManage(tx, input);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Component name is required");
  }
  try {
    const [created] = await tx
      .insert(components)
      .values({
        id: newId(),
        projectId: project.id,
        name,
        description: input.description?.trim() || null,
        leadId: input.leadId ?? null,
      })
      .returning();
    return created;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "A component with that name already exists", {
        reason: "COMPONENT_NAME_TAKEN",
      });
    }
    throw error;
  }
}

export async function updateComponent(
  tx: Transaction,
  input: {
    componentId: string;
    name?: string;
    description?: string | null;
    leadId?: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const [component] = await tx
    .select()
    .from(components)
    .where(eq(components.id, input.componentId))
    .limit(1);
  if (!component) {
    throw new AppError("NOT_FOUND", "Component not found");
  }
  await requireManage(tx, {
    projectId: component.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  try {
    const [updated] = await tx
      .update(components)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description?.trim() || null }
          : {}),
        ...(input.leadId !== undefined ? { leadId: input.leadId } : {}),
      })
      .where(eq(components.id, component.id))
      .returning();
    return updated;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "A component with that name already exists", {
        reason: "COMPONENT_NAME_TAKEN",
      });
    }
    throw error;
  }
}

export async function deleteComponent(
  tx: Transaction,
  input: { componentId: string; actorId: string; instanceAdmin: boolean },
) {
  const [component] = await tx
    .select()
    .from(components)
    .where(eq(components.id, input.componentId))
    .limit(1);
  if (!component) {
    throw new AppError("NOT_FOUND", "Component not found");
  }
  await requireManage(tx, {
    projectId: component.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  await tx.delete(components).where(eq(components.id, component.id));
  return { ok: true as const };
}

export async function listProjectVersions(db: Database, projectId: string) {
  const rows = await db
    .select({
      id: projectVersions.id,
      name: projectVersions.name,
      description: projectVersions.description,
      releaseDate: projectVersions.releaseDate,
      releasedAt: projectVersions.releasedAt,
      total: sql<number>`count(${issues.id})::int`,
      done: sql<number>`count(case when ${statuses.category} = 'done' then 1 end)::int`,
    })
    .from(projectVersions)
    .leftJoin(issues, and(eq(issues.fixVersionId, projectVersions.id), isNull(issues.deletedAt)))
    .leftJoin(statuses, eq(issues.statusId, statuses.id))
    .where(eq(projectVersions.projectId, projectId))
    .groupBy(projectVersions.id)
    .orderBy(asc(projectVersions.releaseDate), asc(projectVersions.name));

  return rows;
}

export async function createVersion(
  tx: Transaction,
  input: {
    projectId: string;
    name: string;
    description?: string | null;
    releaseDate?: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const project = await requireManage(tx, input);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Version name is required");
  }
  try {
    const [created] = await tx
      .insert(projectVersions)
      .values({
        id: newId(),
        projectId: project.id,
        name,
        description: input.description?.trim() || null,
        releaseDate: input.releaseDate ?? null,
      })
      .returning();
    return created;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "A version with that name already exists", {
        reason: "VERSION_NAME_TAKEN",
      });
    }
    throw error;
  }
}

export async function updateVersion(
  tx: Transaction,
  input: {
    versionId: string;
    name?: string;
    description?: string | null;
    releaseDate?: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const [version] = await tx
    .select()
    .from(projectVersions)
    .where(eq(projectVersions.id, input.versionId))
    .limit(1);
  if (!version) {
    throw new AppError("NOT_FOUND", "Version not found");
  }
  await requireManage(tx, {
    projectId: version.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  try {
    const [updated] = await tx
      .update(projectVersions)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.description !== undefined
          ? { description: input.description?.trim() || null }
          : {}),
        ...(input.releaseDate !== undefined ? { releaseDate: input.releaseDate } : {}),
      })
      .where(eq(projectVersions.id, version.id))
      .returning();
    return updated;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "A version with that name already exists", {
        reason: "VERSION_NAME_TAKEN",
      });
    }
    throw error;
  }
}

export async function releaseVersion(
  tx: Transaction,
  input: { versionId: string; actorId: string; instanceAdmin: boolean; released?: boolean },
) {
  const [version] = await tx
    .select()
    .from(projectVersions)
    .where(eq(projectVersions.id, input.versionId))
    .limit(1);
  if (!version) {
    throw new AppError("NOT_FOUND", "Version not found");
  }
  await requireManage(tx, {
    projectId: version.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  const [updated] = await tx
    .update(projectVersions)
    .set({ releasedAt: input.released === false ? null : new Date() })
    .where(eq(projectVersions.id, version.id))
    .returning();
  return updated;
}

export async function deleteVersion(
  tx: Transaction,
  input: { versionId: string; actorId: string; instanceAdmin: boolean; released?: boolean },
) {
  const [version] = await tx
    .select()
    .from(projectVersions)
    .where(eq(projectVersions.id, input.versionId))
    .limit(1);
  if (!version) {
    throw new AppError("NOT_FOUND", "Version not found");
  }
  await requireManage(tx, {
    projectId: version.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  await tx.delete(projectVersions).where(eq(projectVersions.id, version.id));
  return { ok: true as const };
}
