import {
  type Database,
  groupMembers,
  groupResourceRoles,
  type MemberRole,
  memberships,
  pages,
  spaces,
  users,
} from "@app/db";
import { and, eq, isNotNull, isNull, or, sql } from "drizzle-orm";
import { assertCan, type ResourceContext } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { normalizeProjectKey, projectKeyError } from "./project-key";
import type { Transaction } from "./transaction";

export type SpaceSummary = {
  id: string;
  key: string;
  name: string;
  description: string | null;
  defaultRole: MemberRole | null;
  membershipRole: MemberRole | null;
  archivedAt: Date | null;
  createdAt: Date;
  homePageId: string | null;
};

export type SpaceContext = {
  space: typeof spaces.$inferSelect;
  access: ResourceContext;
};

type ReadExecutor = Pick<Database, "select">;

export async function resolveSpaceContext(
  executor: ReadExecutor,
  input: { spaceId: string; userId: string; instanceAdmin: boolean },
): Promise<SpaceContext | null> {
  const [space] = await executor.select().from(spaces).where(eq(spaces.id, input.spaceId)).limit(1);

  if (!space) {
    return null;
  }

  const [membership] = await executor
    .select({ role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.userId),
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, space.id),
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
        eq(groupResourceRoles.resourceType, "space"),
        eq(groupResourceRoles.resourceId, space.id),
      ),
    );

  return {
    space,
    access: {
      kind: "space",
      exists: true,
      archived: space.archivedAt !== null,
      defaultRole: space.defaultRole,
      permissionScheme: space.permissionScheme,
      membershipRole: membership?.role ?? null,
      groupRoles: groupRoles.map((row) => row.role),
      instanceAdmin: input.instanceAdmin,
    },
  };
}

export async function getSpaceByKey(
  db: Database,
  key: string,
): Promise<typeof spaces.$inferSelect | null> {
  const [space] = await db.select().from(spaces).where(eq(spaces.key, key.toUpperCase())).limit(1);

  return space ?? null;
}

export async function getSpaceByExternalId(
  db: Database,
  source: string,
  externalId: string,
): Promise<typeof spaces.$inferSelect | null> {
  const [space] = await db
    .select()
    .from(spaces)
    .where(and(eq(spaces.externalSource, source), eq(spaces.externalId, externalId)))
    .limit(1);

  return space ?? null;
}

export async function listSpaces(
  db: Database,
  input: { userId: string; instanceAdmin: boolean },
): Promise<SpaceSummary[]> {
  const visibility = input.instanceAdmin
    ? undefined
    : or(
        isNotNull(memberships.id),
        isNotNull(spaces.defaultRole),
        sql`exists (
          select 1 from ${groupResourceRoles} gr
          join ${groupMembers} gm on gm.group_id = gr.group_id
          where gm.user_id = ${input.userId}
            and gr.resource_type = 'space'
            and gr.resource_id = ${spaces.id}
        )`,
      );

  const rows = await db
    .select({ space: spaces, membershipRole: memberships.role })
    .from(spaces)
    .leftJoin(
      memberships,
      and(
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, spaces.id),
        eq(memberships.userId, input.userId),
      ),
    )
    .where(and(isNull(spaces.archivedAt), visibility))
    .orderBy(spaces.name);

  return rows.map(({ space, membershipRole }) => ({
    id: space.id,
    key: space.key,
    name: space.name,
    description: space.description,
    defaultRole: space.defaultRole,
    membershipRole,
    archivedAt: space.archivedAt,
    createdAt: space.createdAt,
    homePageId: space.homePageId,
  }));
}

export async function createSpace(
  tx: Transaction,
  input: {
    key: string;
    name: string;
    description?: string | null;
    defaultRole?: MemberRole | null;
    creatorId: string;
    externalSource?: string | null;
    externalId?: string | null;
  },
) {
  const key = normalizeProjectKey(input.key);
  const keyError = projectKeyError(key);
  const name = input.name.trim();

  if (!name) {
    throw new AppError("BAD_REQUEST", "Space name is required", { reason: "NAME_REQUIRED" });
  }

  if (keyError) {
    throw new AppError(
      "BAD_REQUEST",
      keyError === "KEY_RESERVED"
        ? "That space key is reserved"
        : "Use 2–10 letters or digits, starting with a letter",
      { reason: keyError },
    );
  }

  const [existing] = await tx
    .select({ id: spaces.id })
    .from(spaces)
    .where(eq(spaces.key, key))
    .limit(1);

  if (existing) {
    throw new AppError("CONFLICT", "That space key is already in use", {
      reason: "KEY_TAKEN",
    });
  }

  const [created] = await tx
    .insert(spaces)
    .values({
      id: newId(),
      key,
      name,
      description: input.description ?? null,
      defaultRole: input.defaultRole === undefined ? "viewer" : input.defaultRole,
      externalSource: input.externalSource ?? null,
      externalId: input.externalId ?? null,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the space");
  }

  await tx.insert(memberships).values({
    id: newId(),
    userId: input.creatorId,
    resourceType: "space",
    resourceId: created.id,
    role: "admin",
  });

  return created;
}

type SpaceAction =
  | "view"
  | "edit_content"
  | "manage_members"
  | "manage_access"
  | "archive"
  | "restore";

async function requireSpaceAccess(
  executor: ReadExecutor,
  input: { spaceId: string; actorId: string; instanceAdmin: boolean },
  action: SpaceAction,
) {
  const space = await resolveSpaceContext(executor, {
    spaceId: input.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!space) {
    throw new AppError("NOT_FOUND", "Space not found");
  }

  assertCan(space.access, action);
  return space.space;
}

export async function updateSpace(
  tx: Transaction,
  input: {
    spaceId: string;
    name?: string;
    description?: string | null;
    defaultRole?: MemberRole | null;
    externalSource?: string | null;
    externalId?: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const space = await requireSpaceAccess(tx, input, "manage_access");
  const name = input.name === undefined ? space.name : input.name.trim();

  if (!name) {
    throw new AppError("BAD_REQUEST", "Space name is required", { reason: "NAME_REQUIRED" });
  }

  const [updated] = await tx
    .update(spaces)
    .set({
      name,
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.defaultRole !== undefined ? { defaultRole: input.defaultRole } : {}),
      ...(input.externalSource !== undefined ? { externalSource: input.externalSource } : {}),
      ...(input.externalId !== undefined ? { externalId: input.externalId } : {}),
    })
    .where(eq(spaces.id, space.id))
    .returning();

  return updated;
}

export async function setSpaceArchived(
  tx: Transaction,
  input: {
    spaceId: string;
    archived: boolean;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const space = await requireSpaceAccess(tx, input, input.archived ? "archive" : "restore");

  const [updated] = await tx
    .update(spaces)
    .set({ archivedAt: input.archived ? new Date() : null })
    .where(eq(spaces.id, space.id))
    .returning();

  return updated;
}

export async function setSpaceHomePage(
  tx: Transaction,
  input: {
    spaceId: string;
    pageId: string | null;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const space = await requireSpaceAccess(tx, input, "edit_content");

  if (input.pageId) {
    const [page] = await tx
      .select({ id: pages.id, spaceId: pages.spaceId })
      .from(pages)
      .where(and(eq(pages.id, input.pageId), isNull(pages.deletedAt)))
      .limit(1);

    if (!page || page.spaceId !== space.id) {
      throw new AppError("BAD_REQUEST", "Home page must be a page in this space");
    }
  }

  const [updated] = await tx
    .update(spaces)
    .set({ homePageId: input.pageId })
    .where(eq(spaces.id, space.id))
    .returning();

  return updated;
}

async function adminCount(tx: Transaction, spaceId: string): Promise<number> {
  const rows = await tx
    .select({ id: memberships.id })
    .from(memberships)
    .where(
      and(
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, spaceId),
        eq(memberships.role, "admin"),
      ),
    );

  return rows.length;
}

export async function addSpaceMember(
  tx: Transaction,
  input: {
    spaceId: string;
    userId: string;
    role: MemberRole;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const space = await requireSpaceAccess(tx, input, "manage_members");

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
      resourceType: "space",
      resourceId: space.id,
      role: input.role,
    })
    .onConflictDoUpdate({
      target: [memberships.userId, memberships.resourceType, memberships.resourceId],
      set: { role: input.role },
    });

  return { ok: true as const };
}

export async function updateSpaceMember(
  tx: Transaction,
  input: {
    spaceId: string;
    userId: string;
    role: MemberRole;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const space = await requireSpaceAccess(tx, input, "manage_members");

  const [member] = await tx
    .select({ id: memberships.id, role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.userId),
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, space.id),
      ),
    )
    .limit(1);

  if (!member) {
    throw new AppError("NOT_FOUND", "Member not found");
  }

  if (member.role === "admin" && input.role !== "admin") {
    const admins = await adminCount(tx, space.id);
    if (admins <= 1) {
      throw new AppError("CONFLICT", "A space needs at least one admin", {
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

export async function removeSpaceMember(
  tx: Transaction,
  input: {
    spaceId: string;
    userId: string;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const space = await requireSpaceAccess(tx, input, "manage_members");

  const [member] = await tx
    .select({ id: memberships.id, role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.userId),
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, space.id),
      ),
    )
    .limit(1);

  if (!member) {
    throw new AppError("NOT_FOUND", "Member not found");
  }

  if (member.role === "admin") {
    const admins = await adminCount(tx, space.id);
    if (admins <= 1) {
      throw new AppError("CONFLICT", "A space needs at least one admin", {
        reason: "LAST_ADMIN",
      });
    }
  }

  await tx.delete(memberships).where(eq(memberships.id, member.id));
  return { ok: true as const };
}

export async function listSpaceMembers(db: Database, spaceId: string) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(
      and(
        eq(memberships.resourceType, "space"),
        eq(memberships.resourceId, spaceId),
        eq(users.status, "active"),
      ),
    )
    .orderBy(users.name);
}
