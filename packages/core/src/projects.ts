import {
  type Database,
  issues,
  type MemberRole,
  memberships,
  type Project,
  projects,
  type Status,
  statuses,
  transitions,
} from "@app/db";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import type { ResourceContext } from "./authz";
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

  return {
    project,
    access: {
      kind: "project",
      exists: true,
      archived: project.archivedAt !== null,
      defaultRole: project.defaultRole,
      membershipRole: membership?.role ?? null,
      instanceAdmin: input.instanceAdmin,
    },
  };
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

export type CreatedProject = {
  project: Project;
  statuses: Status[];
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

    return { project, statuses: createdStatuses };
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
    : or(isNotNull(memberships.id), isNotNull(projects.defaultRole));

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
