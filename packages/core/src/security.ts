import {
  type Database,
  groupMembers,
  groups,
  type IssueSecurityLevel,
  issueSecurityLevels,
  issueSecurityMembers,
  issues,
  projects,
  spaces,
  users,
} from "@app/db";
import { and, asc, eq, or, type SQL, sql } from "drizzle-orm";
import { writeAuditEvent } from "./audit";
import { assertCan, can, effectiveRole, type ResourceContext, type Role } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import { resolveSpaceContext } from "./spaces";
import type { Transaction } from "./transaction";

export const PERMISSION_ACTIONS = [
  "create_content",
  "edit_content",
  "move_content",
  "delete_content",
  "comment",
  "delete_own_comment",
  "delete_any_comment",
  "log_time",
  "delete_any_worklog",
  "manage_workflow",
  "manage_fields",
  "manage_issue_types",
  "manage_board",
  "manage_members",
  "manage_automation",
  "manage_labels",
  "manage_issue_security",
  "archive",
] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];
export type PermissionScheme = Record<string, Role[]>;

const permissionActionSet = new Set<string>(PERMISSION_ACTIONS);
const roles = new Set<Role>(["viewer", "editor", "admin"]);

function normalizeScheme(input: PermissionScheme): PermissionScheme {
  const scheme: PermissionScheme = {};
  for (const [action, allowed] of Object.entries(input)) {
    if (!permissionActionSet.has(action)) {
      throw new AppError("BAD_REQUEST", "Unknown permission action", {
        reason: "PERMISSION_ACTION",
      });
    }
    if (!Array.isArray(allowed)) {
      throw new AppError("BAD_REQUEST", "Permission roles must be an array");
    }
    const filtered = [...new Set(allowed)].filter((role) => roles.has(role));
    if (filtered.length !== allowed.length) {
      throw new AppError("BAD_REQUEST", "Unsupported permission role");
    }
    scheme[action] = filtered;
  }
  return scheme;
}

async function requirePermissionAdmin(
  db: Pick<Database, "select">,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "manage_permissions");
  return context;
}

export async function getPermissionScheme(
  db: Pick<Database, "select">,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<PermissionScheme> {
  const context = await requirePermissionAdmin(db, input);
  return context.project.permissionScheme;
}

export async function updatePermissionScheme(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    scheme: PermissionScheme;
  },
): Promise<PermissionScheme> {
  await requirePermissionAdmin(tx, input);
  const scheme = normalizeScheme(input.scheme);
  await tx
    .update(projects)
    .set({ permissionScheme: scheme })
    .where(eq(projects.id, input.projectId));
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "permissions.updated",
    resourceType: "project",
    resourceId: input.projectId,
    metadata: { scheme },
  });
  return scheme;
}

async function requireSecurityAdmin(
  db: Pick<Database, "select">,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "manage_issue_security");
  return context;
}

export type SecurityLevelWithMembers = IssueSecurityLevel & {
  members: Array<{ id: string; userId: string | null; groupId: string | null; name: string }>;
};

export async function listSecurityLevels(
  db: Pick<Database, "select">,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<SecurityLevelWithMembers[]> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "view");

  const levels = await db
    .select()
    .from(issueSecurityLevels)
    .where(eq(issueSecurityLevels.projectId, input.projectId))
    .orderBy(asc(issueSecurityLevels.name));

  if (!can(context.access, "manage_issue_security")) {
    return levels.map((level) => ({ ...level, members: [] }));
  }

  const members = await db
    .select({
      id: issueSecurityMembers.id,
      levelId: issueSecurityMembers.levelId,
      userId: issueSecurityMembers.userId,
      groupId: issueSecurityMembers.groupId,
      userName: users.name,
      userEmail: users.email,
      groupName: groups.name,
    })
    .from(issueSecurityMembers)
    .leftJoin(users, eq(issueSecurityMembers.userId, users.id))
    .leftJoin(groups, eq(issueSecurityMembers.groupId, groups.id))
    .innerJoin(issueSecurityLevels, eq(issueSecurityMembers.levelId, issueSecurityLevels.id))
    .where(eq(issueSecurityLevels.projectId, input.projectId));

  return levels.map((level) => ({
    ...level,
    members: members
      .filter((member) => member.levelId === level.id)
      .map((member) => ({
        id: member.id,
        userId: member.userId,
        groupId: member.groupId,
        name: member.groupName ?? member.userName ?? member.userEmail ?? "",
      })),
  }));
}

export async function createSecurityLevel(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    name: string;
    description?: string | null;
  },
) {
  await requireSecurityAdmin(tx, input);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Security level name is required", {
      reason: "NAME_REQUIRED",
    });
  }
  if (name.length > 80) {
    throw new AppError("BAD_REQUEST", "Security level name is too long");
  }
  try {
    const [level] = await tx
      .insert(issueSecurityLevels)
      .values({
        id: newId(),
        projectId: input.projectId,
        name,
        description: input.description?.trim() || null,
      })
      .returning();
    if (!level) throw new AppError("INTERNAL", "Could not create the security level");
    await writeAuditEvent(tx, {
      actorId: input.actorId,
      action: "security_level.created",
      resourceType: "project",
      resourceId: input.projectId,
      metadata: { levelId: level.id, name: level.name },
    });
    return level;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AppError("CONFLICT", "A security level with that name already exists");
    }
    throw error;
  }
}

export async function updateSecurityLevel(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    levelId: string;
    name?: string;
    description?: string | null;
  },
) {
  await requireSecurityAdmin(tx, input);
  const [existing] = await tx
    .select()
    .from(issueSecurityLevels)
    .where(
      and(
        eq(issueSecurityLevels.id, input.levelId),
        eq(issueSecurityLevels.projectId, input.projectId),
      ),
    )
    .limit(1);
  if (!existing) {
    throw new AppError("NOT_FOUND", "Security level not found");
  }
  const [level] = await tx
    .update(issueSecurityLevels)
    .set({
      name: input.name?.trim() || existing.name,
      description:
        input.description === undefined ? existing.description : input.description?.trim() || null,
    })
    .where(eq(issueSecurityLevels.id, existing.id))
    .returning();
  if (!level) throw new AppError("NOT_FOUND", "Security level not found");
  return level;
}

export async function deleteSecurityLevel(
  tx: Transaction,
  input: { projectId: string; actorId: string; instanceAdmin: boolean; levelId: string },
) {
  await requireSecurityAdmin(tx, input);
  const [removed] = await tx
    .delete(issueSecurityLevels)
    .where(
      and(
        eq(issueSecurityLevels.id, input.levelId),
        eq(issueSecurityLevels.projectId, input.projectId),
      ),
    )
    .returning({ id: issueSecurityLevels.id });
  if (!removed) {
    throw new AppError("NOT_FOUND", "Security level not found");
  }
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "security_level.deleted",
    resourceType: "project",
    resourceId: input.projectId,
    metadata: { levelId: input.levelId },
  });
  return { ok: true as const };
}

async function requireSecurityLevel(
  db: Pick<Database, "select">,
  projectId: string,
  levelId: string,
) {
  const [level] = await db
    .select()
    .from(issueSecurityLevels)
    .where(and(eq(issueSecurityLevels.id, levelId), eq(issueSecurityLevels.projectId, projectId)))
    .limit(1);
  if (!level) {
    throw new AppError("NOT_FOUND", "Security level not found");
  }
  return level;
}

export async function addSecurityLevelMember(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    levelId: string;
    userId?: string | null;
    groupId?: string | null;
  },
) {
  await requireSecurityAdmin(tx, input);
  await requireSecurityLevel(tx, input.projectId, input.levelId);
  if (Boolean(input.userId) === Boolean(input.groupId)) {
    throw new AppError("BAD_REQUEST", "Choose one user or one group");
  }
  if (input.userId) {
    const [user] = await tx
      .select({ id: users.id, status: users.status })
      .from(users)
      .where(eq(users.id, input.userId))
      .limit(1);
    if (user?.status !== "active") {
      throw new AppError("BAD_REQUEST", "User not found", { reason: "USER_NOT_FOUND" });
    }
  }
  if (input.groupId) {
    const [group] = await tx
      .select({ id: groups.id })
      .from(groups)
      .where(eq(groups.id, input.groupId))
      .limit(1);
    if (!group) {
      throw new AppError("NOT_FOUND", "Group not found");
    }
  }
  const [member] = await tx
    .insert(issueSecurityMembers)
    .values({
      id: newId(),
      levelId: input.levelId,
      userId: input.userId ?? null,
      groupId: input.groupId ?? null,
    })
    .onConflictDoNothing()
    .returning();
  return member ?? { ok: true as const };
}

export async function removeSecurityLevelMember(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    levelId: string;
    memberId: string;
  },
) {
  await requireSecurityAdmin(tx, input);
  await requireSecurityLevel(tx, input.projectId, input.levelId);
  const [removed] = await tx
    .delete(issueSecurityMembers)
    .where(
      and(
        eq(issueSecurityMembers.id, input.memberId),
        eq(issueSecurityMembers.levelId, input.levelId),
      ),
    )
    .returning({ id: issueSecurityMembers.id });
  if (!removed) {
    throw new AppError("NOT_FOUND", "Security level member not found");
  }
  return { ok: true as const };
}

export async function canViewIssueSecurity(
  db: Pick<Database, "select">,
  input: {
    issueId: string;
    actorId: string;
    instanceAdmin: boolean;
    context?: ResourceContext;
  },
): Promise<boolean> {
  const [issue] = await db
    .select({ securityLevelId: issues.securityLevelId, projectId: issues.projectId })
    .from(issues)
    .where(eq(issues.id, input.issueId))
    .limit(1);
  if (!issue?.securityLevelId) {
    return Boolean(issue);
  }
  if (input.instanceAdmin) {
    return true;
  }
  const context =
    input.context ??
    (
      await resolveProjectContext(db, {
        projectId: issue.projectId,
        userId: input.actorId,
        instanceAdmin: input.instanceAdmin,
      })
    )?.access;
  if (context && effectiveRole(context) === "admin") {
    return true;
  }

  const [member] = await db
    .select({ id: issueSecurityMembers.id })
    .from(issueSecurityMembers)
    .leftJoin(
      groupMembers,
      and(
        eq(groupMembers.groupId, issueSecurityMembers.groupId),
        eq(groupMembers.userId, input.actorId),
      ),
    )
    .where(
      and(
        eq(issueSecurityMembers.levelId, issue.securityLevelId),
        or(eq(issueSecurityMembers.userId, input.actorId), eq(groupMembers.userId, input.actorId)),
      ),
    )
    .limit(1);
  return Boolean(member);
}

export async function assertIssueVisible(
  db: Pick<Database, "select">,
  input: {
    issueId: string;
    actorId: string;
    instanceAdmin: boolean;
    context?: ResourceContext;
  },
): Promise<void> {
  if (!(await canViewIssueSecurity(db, input))) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }
}

export function issueSecurityCondition(access: ResourceContext, actorId: string): SQL | null {
  if (access.instanceAdmin || effectiveRole(access) === "admin") {
    return null;
  }

  return sql`(
    ${issues.securityLevelId} is null
    or exists (
      select 1
      from ${issueSecurityMembers} ism
      left join ${groupMembers} gm
        on gm.group_id = ism.group_id and gm.user_id = ${actorId}
      where ism.level_id = ${issues.securityLevelId}
        and (ism.user_id = ${actorId} or gm.user_id is not null)
    )
  )`;
}

export async function getSpacePermissionScheme(
  db: Pick<Database, "select">,
  input: { spaceId: string; actorId: string; instanceAdmin: boolean },
): Promise<PermissionScheme> {
  const context = await resolveSpaceContext(db, {
    spaceId: input.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) throw new AppError("NOT_FOUND", "Space not found");
  assertCan(context.access, "manage_access");
  return context.space.permissionScheme;
}

export async function updateSpacePermissionScheme(
  tx: Transaction,
  input: {
    spaceId: string;
    actorId: string;
    instanceAdmin: boolean;
    scheme: PermissionScheme;
  },
): Promise<PermissionScheme> {
  const context = await resolveSpaceContext(tx, {
    spaceId: input.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) throw new AppError("NOT_FOUND", "Space not found");
  assertCan(context.access, "manage_access");
  const scheme = normalizeScheme(input.scheme);
  await tx.update(spaces).set({ permissionScheme: scheme }).where(eq(spaces.id, input.spaceId));
  return scheme;
}

export async function setDefaultSecurityLevel(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    levelId: string | null;
  },
): Promise<void> {
  await requireSecurityAdmin(tx, input);
  if (input.levelId) {
    await requireSecurityLevel(tx, input.projectId, input.levelId);
  }
  await tx
    .update(projects)
    .set({ defaultSecurityLevelId: input.levelId })
    .where(eq(projects.id, input.projectId));
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "security_level.default_changed",
    resourceType: "project",
    resourceId: input.projectId,
    metadata: { levelId: input.levelId },
  });
}
