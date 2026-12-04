import { type Database, filterSubscriptions, projects, savedFilters, users } from "@app/db";
import { and, asc, eq } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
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
      deliveryHour: filterSubscriptions.deliveryHour,
      deliveryWeekday: filterSubscriptions.deliveryWeekday,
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
    deliveryHour?: number;
    deliveryWeekday?: number;
    instanceAdmin?: boolean;
  },
) {
  const [filter] = await tx
    .select()
    .from(savedFilters)
    .where(eq(savedFilters.id, input.filterId))
    .limit(1);

  if (!filter) {
    throw new AppError("NOT_FOUND", "Saved filter not found");
  }

  if (filter.ownerId !== input.userId) {
    if (!filter.shared || !filter.projectId) {
      throw new AppError("NOT_FOUND", "Saved filter not found");
    }
    const context = await resolveProjectContext(tx, {
      projectId: filter.projectId,
      userId: input.userId,
      instanceAdmin: input.instanceAdmin ?? false,
    });
    if (!context) {
      throw new AppError("NOT_FOUND", "Saved filter not found");
    }
    assertCan(context.access, "view");
  }

  const deliveryHour = Math.min(Math.max(input.deliveryHour ?? 9, 0), 23);
  const deliveryWeekday = Math.min(Math.max(input.deliveryWeekday ?? 1, 0), 6);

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
      deliveryHour,
      deliveryWeekday,
    })
    .onConflictDoUpdate({
      target: [filterSubscriptions.filterId, filterSubscriptions.userId],
      set: {
        cadence: input.cadence,
        deliveryHour,
        deliveryWeekday,
      },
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
  deliveryHour: number;
  deliveryWeekday: number;
};

export async function listDueFilterSubscriptions(
  db: Database,
  now = new Date(),
): Promise<DueFilterDigest[]> {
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
      deliveryHour: filterSubscriptions.deliveryHour,
      deliveryWeekday: filterSubscriptions.deliveryWeekday,
      lastSentAt: filterSubscriptions.lastSentAt,
    })
    .from(filterSubscriptions)
    .innerJoin(savedFilters, eq(savedFilters.id, filterSubscriptions.filterId))
    .innerJoin(projects, eq(projects.id, savedFilters.projectId))
    .innerJoin(users, eq(users.id, filterSubscriptions.userId))
    .orderBy(asc(filterSubscriptions.lastSentAt))
    .limit(200);

  return rows
    .filter((row) =>
      isDue(
        row.cadence as FilterCadence,
        row.deliveryHour,
        row.deliveryWeekday,
        row.lastSentAt,
        now,
      ),
    )
    .slice(0, 50)
    .map((row) => ({
      ...row,
      cadence: row.cadence as FilterCadence,
    }));
}

function scheduledAt(now: Date, hour: number, weekday?: number): Date {
  const scheduled = new Date(now);
  scheduled.setUTCHours(hour, 0, 0, 0);
  if (weekday !== undefined) {
    const diff = (scheduled.getUTCDay() - weekday + 7) % 7;
    scheduled.setUTCDate(scheduled.getUTCDate() - diff);
  }
  return scheduled;
}

function isDue(
  cadence: FilterCadence,
  hour: number,
  weekday: number,
  lastSentAt: Date | null,
  now: Date,
): boolean {
  const scheduled = cadence === "daily" ? scheduledAt(now, hour) : scheduledAt(now, hour, weekday);
  if (now < scheduled) {
    return false;
  }
  return !lastSentAt || lastSentAt < scheduled;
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
