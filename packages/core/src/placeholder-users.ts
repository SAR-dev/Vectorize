import { type Database, memberships, users, watchers } from "@app/db";
import { and, eq, isNull, sql } from "drizzle-orm";
import { highestRole, type Role } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

export type PlaceholderSource = "confluence" | "jira";

function placeholderEmail(source: PlaceholderSource, externalId: string): string {
  const safe = externalId
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-")
    .slice(0, 80);
  return `${source}-${safe || "user"}@placeholder.invalid`;
}

export async function ensurePlaceholderUser(
  tx: Transaction,
  input: { source: PlaceholderSource; externalId: string; name?: string | null },
) {
  const [existing] = await tx
    .select()
    .from(users)
    .where(and(eq(users.externalSource, input.source), eq(users.externalId, input.externalId)))
    .limit(1);

  if (existing) {
    return existing;
  }

  const [created] = await tx
    .insert(users)
    .values({
      id: newId(),
      email: placeholderEmail(input.source, input.externalId),
      name: input.name?.trim() || `${input.source} user ${input.externalId}`,
      status: "invited",
      isPlaceholder: true,
      externalSource: input.source,
      externalId: input.externalId,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the placeholder user");
  }

  return created;
}

export async function getUserByEmail(db: Database, email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);

  return user ?? null;
}

export async function listPlaceholderUsers(db: Database) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      externalSource: users.externalSource,
      externalId: users.externalId,
    })
    .from(users)
    .where(eq(users.isPlaceholder, true))
    .orderBy(users.externalSource, users.name);
}

async function mergeMemberships(
  tx: Transaction,
  placeholderId: string,
  realUserId: string,
): Promise<void> {
  const rows = await tx.select().from(memberships).where(eq(memberships.userId, placeholderId));

  for (const row of rows) {
    const [existing] = await tx
      .select({ id: memberships.id, role: memberships.role })
      .from(memberships)
      .where(
        and(
          eq(memberships.userId, realUserId),
          eq(memberships.resourceType, row.resourceType),
          eq(memberships.resourceId, row.resourceId),
        ),
      )
      .limit(1);

    if (!existing) {
      await tx.update(memberships).set({ userId: realUserId }).where(eq(memberships.id, row.id));
      continue;
    }

    const role = highestRole([existing.role, row.role]) ?? existing.role;
    if (role !== existing.role) {
      await tx.update(memberships).set({ role }).where(eq(memberships.id, existing.id));
    }
    await tx.delete(memberships).where(eq(memberships.id, row.id));
  }
}

async function mergeWatchers(
  tx: Transaction,
  placeholderId: string,
  realUserId: string,
): Promise<void> {
  const rows = await tx.select().from(watchers).where(eq(watchers.userId, placeholderId));

  for (const row of rows) {
    const condition = row.issueId
      ? and(eq(watchers.userId, realUserId), eq(watchers.issueId, row.issueId))
      : and(
          eq(watchers.userId, realUserId),
          row.pageId ? eq(watchers.pageId, row.pageId) : isNull(watchers.pageId),
        );
    const [existing] = await tx
      .select({ id: watchers.id })
      .from(watchers)
      .where(condition)
      .limit(1);

    if (existing) {
      await tx.delete(watchers).where(eq(watchers.id, row.id));
    } else {
      await tx.update(watchers).set({ userId: realUserId }).where(eq(watchers.id, row.id));
    }
  }
}

/**
 * Repoints every placeholder reference to a real active user, folds memberships with the higher
 * role, removes duplicate watchers/entity links, and deletes the placeholder in one transaction.
 */
export async function mergePlaceholderUser(
  tx: Transaction,
  input: { placeholderId: string; realUserId: string },
) {
  const [placeholder] = await tx
    .select()
    .from(users)
    .where(eq(users.id, input.placeholderId))
    .limit(1);
  const [real] = await tx.select().from(users).where(eq(users.id, input.realUserId)).limit(1);

  if (!placeholder?.isPlaceholder) {
    throw new AppError("NOT_FOUND", "Placeholder user not found");
  }
  if (!real || real.isPlaceholder || real.status !== "active") {
    throw new AppError("BAD_REQUEST", "Choose an active, non-placeholder user");
  }
  if (placeholder.id === real.id) {
    throw new AppError("BAD_REQUEST", "Cannot merge a user into itself");
  }

  await mergeMemberships(tx, placeholder.id, real.id);
  await mergeWatchers(tx, placeholder.id, real.id);

  const scalarUpdates = [
    sql`update issues set assignee_id = ${real.id} where assignee_id = ${placeholder.id}`,
    sql`update issues set reporter_id = ${real.id} where reporter_id = ${placeholder.id}`,
    sql`update issue_links set created_by = ${real.id} where created_by = ${placeholder.id}`,
    sql`update issue_events set actor_id = ${real.id} where actor_id = ${placeholder.id}`,
    sql`update saved_filters set owner_id = ${real.id} where owner_id = ${placeholder.id}`,
    sql`update pages set created_by = ${real.id} where created_by = ${placeholder.id}`,
    sql`update pages set updated_by = ${real.id} where updated_by = ${placeholder.id}`,
    sql`update page_versions set author_id = ${real.id} where author_id = ${placeholder.id}`,
    sql`update comments set author_id = ${real.id} where author_id = ${placeholder.id}`,
    sql`update attachments set uploader_id = ${real.id} where uploader_id = ${placeholder.id}`,
    sql`update notifications set user_id = ${real.id} where user_id = ${placeholder.id}`,
    sql`update notifications set actor_id = ${real.id} where actor_id = ${placeholder.id}`,
    sql`update import_runs set started_by = ${real.id} where started_by = ${placeholder.id}`,
    sql`update sessions set user_id = ${real.id} where user_id = ${placeholder.id}`,
  ];

  for (const statement of scalarUpdates) {
    await tx.execute(statement);
  }

  await tx.execute(sql`
    delete from entity_links placeholder
    where placeholder.target_type = 'user'
      and placeholder.target_id = ${placeholder.id}
      and exists (
        select 1 from entity_links real
        where real.source_type = placeholder.source_type
          and real.source_id = placeholder.source_id
          and real.target_type = 'user'
          and real.target_id = ${real.id}
      )
  `);
  await tx.execute(sql`
    update entity_links
    set target_id = ${real.id}
    where target_type = 'user' and target_id = ${placeholder.id}
  `);

  await tx.delete(users).where(eq(users.id, placeholder.id));

  return real;
}

export async function mergePlaceholderIntoEmail(
  tx: Transaction,
  input: { placeholderId: string; realEmail: string },
) {
  const [real] = await tx
    .select()
    .from(users)
    .where(eq(users.email, input.realEmail.toLowerCase()))
    .limit(1);

  if (!real) {
    throw new AppError("NOT_FOUND", "Target user not found");
  }

  return mergePlaceholderUser(tx, { placeholderId: input.placeholderId, realUserId: real.id });
}

export function canMergePlaceholder(role: Role | null): boolean {
  return role === "admin";
}

export async function listUsersForAdmin(db: Database) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      status: users.status,
      isAdmin: users.isAdmin,
      isPlaceholder: users.isPlaceholder,
      externalSource: users.externalSource,
      externalId: users.externalId,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(users.isPlaceholder, users.name);
}
