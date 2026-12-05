import {
  type Database,
  groupMembers,
  groupResourceRoles,
  issues,
  type MemberRole,
  memberships,
  type Project,
  type ProjectIssueType,
  projectRoleMembers,
  projectRoles,
  projects,
  type Status,
  seedProjectIssueTypes,
  statuses,
  transitions,
  users,
} from "@app/db";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { assertCan, type ResourceContext } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import {
  defaultRoleForAccess,
  normalizeProjectKey,
  type ProjectAccess,
  projectKeyError,
} from "./project-key";
import type { Transaction } from "./transaction";
import {
  assertValidWorkflowTemplate,
  initialStatusName,
  isWorkflowTemplateId,
  WORKFLOW_TEMPLATES,
  type WorkflowTemplateId,
} from "./workflows";

export type { ProjectAccess, ProjectKeyError } from "./project-key";
export {
  defaultRoleForAccess,
  normalizeProjectKey,
  PROJECT_KEY_PATTERN,
  projectKeyError,
  RESERVED_PROJECT_KEYS,
  suggestProjectKey,
} from "./project-key";

export type ProjectSummary = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  defaultRole: MemberRole | null;
  membershipRole: MemberRole | null;
  archivedAt: Date | null;
  createdAt: Date;
  openIssueCount: number;
  lastActivityAt: Date;
};

export type ProjectContext = {
  project: Project;
  access: ResourceContext;
};

type ReadExecutor = Pick<Database, "select">;

export async function getProjectByKey(db: Database, key: string): Promise<Project | null> {
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.key, key.toUpperCase()))
    .limit(1);

  return project ?? null;
}

export async function resolveProjectContext(
  executor: ReadExecutor,
  input: { projectId: string; userId: string; instanceAdmin: boolean },
): Promise<ProjectContext | null> {
  const [project] = await executor
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project) {
    return null;
  }

  const [membership] = await executor
    .select({ role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.userId),
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, project.id),
      ),
    )
    .limit(1);

  const groupRoles = await executor
    .select({ role: groupResourceRoles.role })
    .from(groupResourceRoles)
    .innerJoin(
      groupMembers,
      and(
        eq(groupMembers.groupId, groupResourceRoles.groupId),
        eq(groupMembers.userId, input.userId),
      ),
    )
    .where(
      and(
        eq(groupResourceRoles.resourceType, "project"),
        eq(groupResourceRoles.resourceId, project.id),
      ),
    );

  const customRoles = await executor
    .select({ extraPermissions: projectRoles.extraPermissions })
    .from(projectRoleMembers)
    .innerJoin(projectRoles, eq(projectRoles.id, projectRoleMembers.roleId))
    .where(
      and(eq(projectRoleMembers.userId, input.userId), eq(projectRoles.projectId, project.id)),
    );

  return {
    project,
    access: {
      kind: "project",
      exists: true,
      archived: project.archivedAt !== null,
      defaultRole: project.defaultRole,
      membershipRole: membership?.role ?? null,
      groupRoles: groupRoles.map((row) => row.role),
      permissionScheme: project.permissionScheme,
      extraPermissions: [...new Set(customRoles.flatMap((role) => role.extraPermissions))],
      instanceAdmin: input.instanceAdmin,
    },
  };
}

async function requireProjectManage(
  tx: Transaction,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<Project> {
  const context = await resolveProjectContext(tx, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "manage_members");
  return context.project;
}

async function projectAdminCount(tx: Transaction, projectId: string): Promise<number> {
  const rows = await tx
    .select({ id: memberships.id })
    .from(memberships)
    .where(
      and(
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, projectId),
        eq(memberships.role, "admin"),
      ),
    );

  return rows.length;
}

export async function addProjectMember(
  tx: Transaction,
  input: {
    projectId: string;
    userId: string;
    role: MemberRole;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const project = await requireProjectManage(tx, input);

  const [user] = await tx
    .select({ id: users.id, status: users.status })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);

  if (user?.status !== "active") {
    throw new AppError("NOT_FOUND", "User not found");
  }

  await tx
    .insert(memberships)
    .values({
      id: newId(),
      userId: user.id,
      resourceType: "project",
      resourceId: project.id,
      role: input.role,
    })
    .onConflictDoUpdate({
      target: [memberships.userId, memberships.resourceType, memberships.resourceId],
      set: { role: input.role },
    });

  return { ok: true as const };
}

export async function updateProjectMember(
  tx: Transaction,
  input: {
    projectId: string;
    userId: string;
    role: MemberRole;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const project = await requireProjectManage(tx, input);

  const [member] = await tx
    .select({ id: memberships.id, role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.userId),
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, project.id),
      ),
    )
    .limit(1);

  if (!member) {
    throw new AppError("NOT_FOUND", "Member not found");
  }

  if (member.role === "admin" && input.role !== "admin") {
    if ((await projectAdminCount(tx, project.id)) <= 1) {
      throw new AppError("CONFLICT", "A project needs at least one admin", {
        reason: "LAST_ADMIN",
      });
    }
  }

  const [updated] = await tx
    .update(memberships)
    .set({ role: input.role })
    .where(eq(memberships.id, member.id))
    .returning();

  return updated;
}

export async function removeProjectMember(
  tx: Transaction,
  input: {
    projectId: string;
    userId: string;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const project = await requireProjectManage(tx, input);

  const [member] = await tx
    .select({ id: memberships.id, role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.userId),
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, project.id),
      ),
    )
    .limit(1);

  if (!member) {
    throw new AppError("NOT_FOUND", "Member not found");
  }

  if (member.role === "admin" && (await projectAdminCount(tx, project.id)) <= 1) {
    throw new AppError("CONFLICT", "A project needs at least one admin", {
      reason: "LAST_ADMIN",
    });
  }

  await tx.delete(memberships).where(eq(memberships.id, member.id));
  return { ok: true as const };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  );
}

export type CreateProjectInput = {
  name: string;
  key: string;
  workflow?: string;
  access: ProjectAccess;
  creatorId: string;
};

export type BoardSwimlane = "none" | "assignee" | "priority" | "epic";

export async function updateProjectBoard(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    swimlane: BoardSwimlane;
  },
): Promise<Project> {
  const context = await resolveProjectContext(tx, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  assertCan(context.access, "manage_board");

  if (!["none", "assignee", "priority", "epic"].includes(input.swimlane)) {
    throw new AppError("BAD_REQUEST", "Invalid board swimlane", {
      reason: "BOARD_SWIMLANE_INVALID",
    });
  }

  const [updated] = await tx
    .update(projects)
    .set({ boardSwimlane: input.swimlane })
    .where(eq(projects.id, input.projectId))
    .returning();

  if (!updated) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  return updated;
}

export type CreatedProject = {
  project: Project;
  statuses: Status[];
  issueTypes: ProjectIssueType[];
};

/**
 * Create the project, its default workflow, and the creator's admin membership in one transaction.
 * The board is the ordered status list, so no separate board row is required in v1.
 */
export async function createProject(
  tx: Transaction,
  input: CreateProjectInput,
): Promise<CreatedProject> {
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Project name is required", { reason: "NAME_REQUIRED" });
  }

  if (name.length > 120) {
    throw new AppError("BAD_REQUEST", "Project name is too long", { reason: "NAME_TOO_LONG" });
  }

  const key = normalizeProjectKey(input.key);
  const keyError = projectKeyError(key);

  if (keyError) {
    throw new AppError(
      "BAD_REQUEST",
      keyError === "KEY_RESERVED"
        ? "That project key is reserved"
        : "Use 2–10 letters or digits, starting with a letter",
      { reason: keyError },
    );
  }

  const workflowId: WorkflowTemplateId =
    input.workflow && isWorkflowTemplateId(input.workflow) ? input.workflow : "simple";
  const template = WORKFLOW_TEMPLATES[workflowId];
  assertValidWorkflowTemplate(template);

  const [existing] = await tx
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.key, key))
    .limit(1);

  if (existing) {
    throw new AppError("CONFLICT", "That project key is already in use", {
      reason: "KEY_TAKEN",
    });
  }

  const projectId = newId();
  const defaultRole = defaultRoleForAccess(input.access);

  try {
    const [project] = await tx
      .insert(projects)
      .values({
        id: projectId,
        key,
        name,
        description: null,
        defaultRole,
        estimateUnit: "points",
      })
      .returning();

    if (!project) {
      throw new AppError("INTERNAL", "Could not create the project");
    }

    const issueTypes = await seedProjectIssueTypes(tx, projectId);

    const statusRows = template.statuses.map((status, position) => ({
      id: newId(),
      projectId,
      name: status.name,
      category: status.category,
      color: null,
      position,
      isInitial: position === 0,
    }));

    const statusIdByName = new Map(statusRows.map((status) => [status.name, status.id]));
    const createdStatuses = await tx.insert(statuses).values(statusRows).returning();

    const transitionRows = template.transitions.map((transition) => {
      const toStatusId = statusIdByName.get(transition.to);
      if (!toStatusId) {
        throw new AppError("INTERNAL", `Missing status ${transition.to}`);
      }

      const fromStatusId =
        transition.from === null ? null : (statusIdByName.get(transition.from) ?? null);

      if (transition.from !== null && !fromStatusId) {
        throw new AppError("INTERNAL", `Missing status ${transition.from}`);
      }

      return {
        id: newId(),
        projectId,
        name: null,
        fromStatusId,
        toStatusId,
        rules: transition.rules ?? {},
      };
    });

    await tx.insert(transitions).values(transitionRows);

    await tx.insert(memberships).values({
      id: newId(),
      userId: input.creatorId,
      resourceType: "project",
      resourceId: projectId,
      role: "admin",
    });

    return { project, statuses: createdStatuses, issueTypes };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "That project key is already in use", {
        reason: "KEY_TAKEN",
        cause: error,
      });
    }

    throw error;
  }
}

export async function listProjects(
  db: Database,
  input: { userId: string; isInstanceAdmin: boolean; includeStats?: boolean },
): Promise<ProjectSummary[]> {
  const visibility = input.isInstanceAdmin
    ? undefined
    : or(
        isNotNull(memberships.id),
        isNotNull(projects.defaultRole),
        sql`exists (
          select 1 from ${groupResourceRoles} gr
          join ${groupMembers} gm on gm.group_id = gr.group_id
          where gm.user_id = ${input.userId}
            and gr.resource_type = 'project'
            and gr.resource_id = ${projects.id}
        )`,
      );

  if (input.includeStats === false) {
    const rows = await db
      .select({ project: projects, membershipRole: memberships.role })
      .from(projects)
      .leftJoin(
        memberships,
        and(
          eq(memberships.resourceType, "project"),
          eq(memberships.resourceId, projects.id),
          eq(memberships.userId, input.userId),
        ),
      )
      .where(and(isNull(projects.archivedAt), visibility))
      .orderBy(projects.createdAt);

    return rows.map(({ project, membershipRole }) => ({
      id: project.id,
      key: project.key,
      name: project.name,
      description: project.description,
      defaultRole: project.defaultRole,
      membershipRole,
      archivedAt: project.archivedAt,
      createdAt: project.createdAt,
      openIssueCount: 0,
      lastActivityAt: project.createdAt,
    }));
  }

  const openIssueCount = sql<number>`(
    select count(*)
    from ${issues}
    join ${statuses} on ${statuses.id} = ${issues.statusId}
    where ${issues.projectId} = ${projects.id}
      and ${issues.deletedAt} is null
      and ${statuses.category} <> 'done'
  )`;
  const lastActivityAt = sql<Date>`coalesce(
    (
      select max(${issues.updatedAt})
      from ${issues}
      where ${issues.projectId} = ${projects.id}
        and ${issues.deletedAt} is null
    ),
    ${projects.createdAt}
  )`;

  const rows = await db
    .select({
      project: projects,
      membershipRole: memberships.role,
      openIssueCount,
      lastActivityAt,
    })
    .from(projects)
    .leftJoin(
      memberships,
      and(
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, projects.id),
        eq(memberships.userId, input.userId),
      ),
    )
    .where(and(isNull(projects.archivedAt), visibility))
    .orderBy(projects.createdAt);

  return rows.map(({ project, membershipRole, ...extra }) => ({
    id: project.id,
    key: project.key,
    name: project.name,
    description: project.description,
    defaultRole: project.defaultRole,
    membershipRole,
    archivedAt: project.archivedAt,
    createdAt: project.createdAt,
    openIssueCount: Number(extra.openIssueCount),
    lastActivityAt: new Date(extra.lastActivityAt),
  }));
}

export function projectInitialStatusName(templateId: WorkflowTemplateId = "simple"): string {
  return initialStatusName(WORKFLOW_TEMPLATES[templateId]);
}
