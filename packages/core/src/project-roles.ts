import { type Database, type MemberRole, projectRoleMembers, projectRoles, users } from "@app/db";
import { and, asc, eq } from "drizzle-orm";
import { writeAuditEvent } from "./audit";
import { type Action, assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

export const CUSTOM_ROLE_PERMISSIONS: Action[] = [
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
  "set_issue_security",
  "manage_permissions",
  "manage_webhooks",
  "archive",
];

const allowed = new Set<string>(CUSTOM_ROLE_PERMISSIONS);

async function requireRoleAdmin(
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
  assertCan(context.access, "manage_access");
  return context;
}

export type ProjectRoleView = {
  id: string;
  name: string;
  baseRole: MemberRole;
  extraPermissions: string[];
  members: Array<{ id: string; name: string; email: string }>;
};

export async function listProjectRoles(
  db: Pick<Database, "select">,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<ProjectRoleView[]> {
  await requireRoleAdmin(db, input);
  const roles = await db
    .select()
    .from(projectRoles)
    .where(eq(projectRoles.projectId, input.projectId))
    .orderBy(asc(projectRoles.name));
  const members = await db
    .select({
      roleId: projectRoleMembers.roleId,
      id: users.id,
      name: users.name,
      email: users.email,
    })
    .from(projectRoleMembers)
    .innerJoin(users, eq(projectRoleMembers.userId, users.id))
    .innerJoin(projectRoles, eq(projectRoles.id, projectRoleMembers.roleId))
    .where(eq(projectRoles.projectId, input.projectId));

  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    baseRole: role.baseRole,
    extraPermissions: role.extraPermissions,
    members: members
      .filter((member) => member.roleId === role.id)
      .map((member) => ({ id: member.id, name: member.name, email: member.email })),
  }));
}

export async function createProjectRole(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    name: string;
    baseRole: MemberRole;
    extraPermissions: string[];
  },
) {
  await requireRoleAdmin(tx, input);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Role name is required", { reason: "NAME_REQUIRED" });
  }
  const extras = [...new Set(input.extraPermissions)];
  if (extras.some((permission) => !allowed.has(permission))) {
    throw new AppError("BAD_REQUEST", "Unsupported role permission");
  }
  try {
    const [role] = await tx
      .insert(projectRoles)
      .values({
        id: newId(),
        projectId: input.projectId,
        name,
        baseRole: input.baseRole,
        extraPermissions: extras,
      })
      .returning();
    if (!role) throw new AppError("INTERNAL", "Could not create the role");
    await writeAuditEvent(tx, {
      actorId: input.actorId,
      action: "role.created",
      resourceType: "project_role",
      resourceId: role.id,
      metadata: { projectId: input.projectId, name: role.name, baseRole: role.baseRole },
    });
    return role;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AppError("CONFLICT", "A role with that name already exists");
    }
    throw error;
  }
}

export async function updateProjectRole(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    roleId: string;
    name?: string;
    baseRole?: MemberRole;
    extraPermissions?: string[];
  },
) {
  await requireRoleAdmin(tx, input);
  const [existing] = await tx
    .select()
    .from(projectRoles)
    .where(and(eq(projectRoles.id, input.roleId), eq(projectRoles.projectId, input.projectId)))
    .limit(1);
  if (!existing) throw new AppError("NOT_FOUND", "Role not found");
  const extras = input.extraPermissions
    ? [...new Set(input.extraPermissions)]
    : existing.extraPermissions;
  if (extras.some((permission) => !allowed.has(permission))) {
    throw new AppError("BAD_REQUEST", "Unsupported role permission");
  }
  const [role] = await tx
    .update(projectRoles)
    .set({
      name: input.name?.trim() || existing.name,
      baseRole: input.baseRole ?? existing.baseRole,
      extraPermissions: extras,
    })
    .where(eq(projectRoles.id, existing.id))
    .returning();
  if (!role) throw new AppError("NOT_FOUND", "Role not found");
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "role.updated",
    resourceType: "project_role",
    resourceId: role.id,
    metadata: { projectId: input.projectId, name: role.name },
  });
  return role;
}

export async function deleteProjectRole(
  tx: Transaction,
  input: { projectId: string; actorId: string; instanceAdmin: boolean; roleId: string },
) {
  await requireRoleAdmin(tx, input);
  const [removed] = await tx
    .delete(projectRoles)
    .where(and(eq(projectRoles.id, input.roleId), eq(projectRoles.projectId, input.projectId)))
    .returning({ id: projectRoles.id });
  if (!removed) throw new AppError("NOT_FOUND", "Role not found");
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "role.deleted",
    resourceType: "project_role",
    resourceId: input.roleId,
    metadata: { projectId: input.projectId },
  });
  return { ok: true as const };
}

export async function addProjectRoleMember(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    roleId: string;
    email: string;
  },
) {
  await requireRoleAdmin(tx, input);
  const [role] = await tx
    .select()
    .from(projectRoles)
    .where(and(eq(projectRoles.id, input.roleId), eq(projectRoles.projectId, input.projectId)))
    .limit(1);
  if (!role) throw new AppError("NOT_FOUND", "Role not found");
  const [user] = await tx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email.trim().toLowerCase()))
    .limit(1);
  if (!user) throw new AppError("NOT_FOUND", "User not found");
  await tx
    .insert(projectRoleMembers)
    .values({ roleId: input.roleId, userId: user.id })
    .onConflictDoNothing();
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "role.member_added",
    resourceType: "project_role",
    resourceId: input.roleId,
    metadata: { projectId: input.projectId, userId: user.id },
  });
  return { ok: true as const };
}

export async function removeProjectRoleMember(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    roleId: string;
    userId: string;
  },
) {
  await requireRoleAdmin(tx, input);
  const [role] = await tx
    .select()
    .from(projectRoles)
    .where(and(eq(projectRoles.id, input.roleId), eq(projectRoles.projectId, input.projectId)))
    .limit(1);
  if (!role) throw new AppError("NOT_FOUND", "Role not found");
  await tx
    .delete(projectRoleMembers)
    .where(
      and(eq(projectRoleMembers.roleId, input.roleId), eq(projectRoleMembers.userId, input.userId)),
    );
  await writeAuditEvent(tx, {
    actorId: input.actorId,
    action: "role.member_removed",
    resourceType: "project_role",
    resourceId: input.roleId,
    metadata: { projectId: input.projectId, userId: input.userId },
  });
  return { ok: true as const };
}
