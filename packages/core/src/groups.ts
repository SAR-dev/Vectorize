import {
  type Database,
  groupMembers,
  groupResourceRoles,
  groups,
  type MemberRole,
  projects,
  spaces,
  users,
} from "@app/db";
import { and, asc, eq, sql } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

function requireInstanceAdmin(actorId: string, instanceAdmin: boolean): void {
  if (!instanceAdmin) {
    throw new AppError("NOT_FOUND", "Not found");
  }
  void actorId;
}

export async function listGroups(db: Database) {
  return db
    .select({
      id: groups.id,
      name: groups.name,
      description: groups.description,
      memberCount: sql<number>`(
        select count(*)::int from ${groupMembers}
        where ${groupMembers.groupId} = ${groups.id}
      )`,
    })
    .from(groups)
    .orderBy(asc(groups.name));
}

export async function getGroup(db: Database, groupId: string) {
  const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1);
  if (!group) {
    throw new AppError("NOT_FOUND", "Group not found");
  }

  const members = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(groupMembers)
    .innerJoin(users, eq(groupMembers.userId, users.id))
    .where(eq(groupMembers.groupId, groupId))
    .orderBy(asc(users.name));

  const roles = await db
    .select({
      id: groupResourceRoles.id,
      resourceType: groupResourceRoles.resourceType,
      resourceId: groupResourceRoles.resourceId,
      role: groupResourceRoles.role,
    })
    .from(groupResourceRoles)
    .where(eq(groupResourceRoles.groupId, groupId));

  return { group, members, roles };
}

export async function createGroup(
  tx: Transaction,
  input: { actorId: string; instanceAdmin: boolean; name: string; description?: string | null },
) {
  requireInstanceAdmin(input.actorId, input.instanceAdmin);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Group name is required", { reason: "NAME_REQUIRED" });
  }
  try {
    const [group] = await tx
      .insert(groups)
      .values({ id: newId(), name, description: input.description?.trim() || null })
      .returning();
    if (!group) {
      throw new AppError("INTERNAL", "Could not create the group");
    }
    return group;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AppError("CONFLICT", "A group with that name already exists");
    }
    throw error;
  }
}

export async function addGroupMember(
  tx: Transaction,
  input: { actorId: string; instanceAdmin: boolean; groupId: string; email: string },
) {
  requireInstanceAdmin(input.actorId, input.instanceAdmin);
  const [group] = await tx.select().from(groups).where(eq(groups.id, input.groupId)).limit(1);
  if (!group) {
    throw new AppError("NOT_FOUND", "Group not found");
  }
  const [user] = await tx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email.trim().toLowerCase()))
    .limit(1);
  if (!user) {
    throw new AppError("NOT_FOUND", "User not found");
  }
  await tx
    .insert(groupMembers)
    .values({ groupId: input.groupId, userId: user.id })
    .onConflictDoNothing();
  return { ok: true as const };
}

export async function removeGroupMember(
  tx: Transaction,
  input: { actorId: string; instanceAdmin: boolean; groupId: string; userId: string },
) {
  requireInstanceAdmin(input.actorId, input.instanceAdmin);
  await tx
    .delete(groupMembers)
    .where(and(eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, input.userId)));
  return { ok: true as const };
}

export async function assignGroupRole(
  tx: Transaction,
  input: {
    actorId: string;
    instanceAdmin: boolean;
    groupId: string;
    resourceType: "project" | "space";
    resourceId: string;
    role: MemberRole;
  },
) {
  requireInstanceAdmin(input.actorId, input.instanceAdmin);
  const [group] = await tx.select().from(groups).where(eq(groups.id, input.groupId)).limit(1);
  if (!group) {
    throw new AppError("NOT_FOUND", "Group not found");
  }

  if (input.resourceType === "project") {
    const [resource] = await tx
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, input.resourceId))
      .limit(1);
    if (!resource) throw new AppError("NOT_FOUND", "Project not found");
  } else {
    const [resource] = await tx
      .select({ id: spaces.id })
      .from(spaces)
      .where(eq(spaces.id, input.resourceId))
      .limit(1);
    if (!resource) throw new AppError("NOT_FOUND", "Space not found");
  }

  const [role] = await tx
    .insert(groupResourceRoles)
    .values({
      id: newId(),
      groupId: input.groupId,
      resourceType: input.resourceType,
      resourceId: input.resourceId,
      role: input.role,
    })
    .onConflictDoUpdate({
      target: [
        groupResourceRoles.groupId,
        groupResourceRoles.resourceType,
        groupResourceRoles.resourceId,
      ],
      set: { role: input.role },
    })
    .returning();
  return role;
}

export async function removeGroupRole(
  tx: Transaction,
  input: { actorId: string; instanceAdmin: boolean; roleId: string },
) {
  requireInstanceAdmin(input.actorId, input.instanceAdmin);
  await tx.delete(groupResourceRoles).where(eq(groupResourceRoles.id, input.roleId));
  return { ok: true as const };
}

async function requireProjectManager(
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
  assertCan(context.access, "manage_members");
  return context;
}

export async function listProjectGroupGrants(
  db: Pick<Database, "select">,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  await requireProjectManager(db, input);
  return db
    .select({
      id: groupResourceRoles.id,
      groupId: groups.id,
      groupName: groups.name,
      role: groupResourceRoles.role,
      memberCount: sql<number>`(
        select count(*)::int from ${groupMembers}
        where ${groupMembers.groupId} = ${groups.id}
      )`,
    })
    .from(groupResourceRoles)
    .innerJoin(groups, eq(groupResourceRoles.groupId, groups.id))
    .where(
      and(
        eq(groupResourceRoles.resourceType, "project"),
        eq(groupResourceRoles.resourceId, input.projectId),
      ),
    )
    .orderBy(asc(groups.name));
}

export async function assignProjectGroupRole(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    groupId: string;
    role: MemberRole;
  },
) {
  await requireProjectManager(tx, input);
  const [group] = await tx
    .select({ id: groups.id })
    .from(groups)
    .where(eq(groups.id, input.groupId))
    .limit(1);
  if (!group) {
    throw new AppError("NOT_FOUND", "Group not found");
  }
  const [grant] = await tx
    .insert(groupResourceRoles)
    .values({
      id: newId(),
      groupId: input.groupId,
      resourceType: "project",
      resourceId: input.projectId,
      role: input.role,
    })
    .onConflictDoUpdate({
      target: [
        groupResourceRoles.groupId,
        groupResourceRoles.resourceType,
        groupResourceRoles.resourceId,
      ],
      set: { role: input.role },
    })
    .returning();
  return grant;
}

export async function removeProjectGroupRole(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    grantId: string;
  },
) {
  await requireProjectManager(tx, input);
  const [removed] = await tx
    .delete(groupResourceRoles)
    .where(
      and(
        eq(groupResourceRoles.id, input.grantId),
        eq(groupResourceRoles.resourceType, "project"),
        eq(groupResourceRoles.resourceId, input.projectId),
      ),
    )
    .returning({ id: groupResourceRoles.id });
  if (!removed) {
    throw new AppError("NOT_FOUND", "Group access grant not found");
  }
  return { ok: true as const };
}

export async function listAssignableGroups(db: Pick<Database, "select">) {
  return db.select({ id: groups.id, name: groups.name }).from(groups).orderBy(asc(groups.name));
}
