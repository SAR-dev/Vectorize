import { type Database, type MemberRole, memberships, spaces, users } from "@app/db";
import { and, eq, isNotNull, isNull, or } from "drizzle-orm";
import type { ResourceContext } from "./authz";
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

  return {
    space,
    access: {
      kind: "space",
      exists: true,
      archived: space.archivedAt !== null,
      defaultRole: space.defaultRole,
      membershipRole: membership?.role ?? null,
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

export async function listSpaces(
  db: Database,
  input: { userId: string; instanceAdmin: boolean },
): Promise<SpaceSummary[]> {
  const visibility = input.instanceAdmin
    ? undefined
    : or(isNotNull(memberships.id), isNotNull(spaces.defaultRole));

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
