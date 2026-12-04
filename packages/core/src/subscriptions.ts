import { type Database, filterSubscriptions, projects, savedFilters, users } from "@app/db";
import { and, asc, eq, isNull, lte, or } from "drizzle-orm";
import { AppError } from "./errors";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

export type FilterCadence = "daily" | "weekly";

export async function listFilterSubscriptions(
  db: Database,
  input: { userId: string; projectId: string },
) {
  return db
    .select({
      id: filterSubscriptions.id,
      filterId: filterSubscriptions.filterId,
      cadence: filterSubscriptions.cadence,
      lastSentAt: filterSubscriptions.lastSentAt,
      name: savedFilters.name,
    })
    .from(filterSubscriptions)
    .innerJoin(savedFilters, eq(savedFilters.id, filterSubscriptions.filterId))
    .where(
      and(
        eq(filterSubscriptions.userId, input.userId),
        eq(savedFilters.projectId, input.projectId),
      ),
    )
    .orderBy(asc(savedFilters.name));
}

export async function setFilterSubscription(
  tx: Transaction,
  input: {
    filterId: string;
    userId: string;
    cadence: FilterCadence | "off";
  },
) {
  const [filter] = await tx
    .select()
    .from(savedFilters)
    .where(eq(savedFilters.id, input.filterId))
    .limit(1);

  if (!filter || filter.ownerId !== input.userId) {
    throw new AppError("NOT_FOUND", "Saved filter not found");
  }

  if (input.cadence === "off") {
    await tx
      .delete(filterSubscriptions)
      .where(
        and(
          eq(filterSubscriptions.filterId, input.filterId),
          eq(filterSubscriptions.userId, input.userId),
        ),
      );
    return null;
  }

  const [subscription] = await tx
    .insert(filterSubscriptions)
    .values({
      id: newId(),
      filterId: input.filterId,
      userId: input.userId,
      cadence: input.cadence,
    })
    .onConflictDoUpdate({
      target: [filterSubscriptions.filterId, filterSubscriptions.userId],
      set: { cadence: input.cadence },
    })
    .returning();

  return subscription ?? null;
}

export type DueFilterDigest = {
  subscriptionId: string;
  filterId: string;
  filterName: string;
  query: string;
  projectId: string;
  projectKey: string;
  projectName: string;
  userId: string;
  email: string;
  name: string | null;
  locale: string | null;
  cadence: FilterCadence;
};

export async function listDueFilterSubscriptions(
  db: Database,
  now = new Date(),
): Promise<DueFilterDigest[]> {
  const dailyCutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const weeklyCutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      subscriptionId: filterSubscriptions.id,
      filterId: savedFilters.id,
      filterName: savedFilters.name,
      query: savedFilters.query,
      projectId: projects.id,
      projectKey: projects.key,
      projectName: projects.name,
      userId: users.id,
      email: users.email,
      name: users.name,
      locale: users.locale,
      cadence: filterSubscriptions.cadence,
    })
    .from(filterSubscriptions)
    .innerJoin(savedFilters, eq(savedFilters.id, filterSubscriptions.filterId))
    .innerJoin(projects, eq(projects.id, savedFilters.projectId))
    .innerJoin(users, eq(users.id, filterSubscriptions.userId))
    .where(
      or(
        and(
          eq(filterSubscriptions.cadence, "daily"),
          or(
            isNull(filterSubscriptions.lastSentAt),
            lte(filterSubscriptions.lastSentAt, dailyCutoff),
          ),
        ),
        and(
          eq(filterSubscriptions.cadence, "weekly"),
          or(
            isNull(filterSubscriptions.lastSentAt),
            lte(filterSubscriptions.lastSentAt, weeklyCutoff),
          ),
        ),
      ),
    )
    .orderBy(asc(filterSubscriptions.lastSentAt))
    .limit(50);

  return rows.map((row) => ({
    ...row,
    cadence: row.cadence as FilterCadence,
  }));
}

export async function markFilterSubscriptionSent(
  db: Database,
  subscriptionId: string,
  now = new Date(),
): Promise<void> {
  await db
    .update(filterSubscriptions)
    .set({ lastSentAt: now })
    .where(eq(filterSubscriptions.id, subscriptionId));
}
