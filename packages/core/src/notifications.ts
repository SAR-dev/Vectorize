import {
  type Database,
  issues,
  notifications,
  pages,
  projects,
  spaces,
  users,
  watchers,
} from "@app/db";
import { and, desc, eq, isNull, notInArray, sql } from "drizzle-orm";
import { AppError } from "./errors";
import { newId } from "./ids";
import {
  disabledInAppNotificationTypes,
  getNotificationPreferences,
} from "./notification-preferences";
import type { Transaction } from "./transaction";

export async function ensureWatcher(
  tx: Transaction,
  issueId: string,
  userId: string,
): Promise<void> {
  await tx.insert(watchers).values({ id: newId(), issueId, userId }).onConflictDoNothing();
}

export async function removeWatcher(
  tx: Transaction,
  issueId: string,
  userId: string,
): Promise<void> {
  await tx.delete(watchers).where(and(eq(watchers.issueId, issueId), eq(watchers.userId, userId)));
}

export async function isWatching(db: Database, issueId: string, userId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: watchers.id })
    .from(watchers)
    .where(and(eq(watchers.issueId, issueId), eq(watchers.userId, userId)))
    .limit(1);

  return Boolean(row);
}

export async function notifyIssueWatchers(
  tx: Transaction,
  input: {
    issueId: string;
    actorId: string;
    type: string;
    payload?: Record<string, unknown>;
    excludeUserIds?: string[];
  },
): Promise<number> {
  const rows = await tx
    .select({ userId: watchers.userId })
    .from(watchers)
    .where(eq(watchers.issueId, input.issueId));

  const excluded = new Set([input.actorId, ...(input.excludeUserIds ?? [])]);
  const recipients = [...new Set(rows.map((row) => row.userId))].filter(
    (userId) => !excluded.has(userId),
  );

  if (recipients.length === 0) {
    return 0;
  }

  await tx.insert(notifications).values(
    recipients.map((userId) => ({
      id: newId(),
      userId,
      type: input.type,
      actorId: input.actorId,
      issueId: input.issueId,
      payload: input.payload ?? {},
    })),
  );

  return recipients.length;
}

export async function ensurePageWatcher(
  tx: Transaction,
  pageId: string,
  userId: string,
): Promise<void> {
  await tx.insert(watchers).values({ id: newId(), pageId, userId }).onConflictDoNothing();
}

export async function removePageWatcher(
  tx: Transaction,
  pageId: string,
  userId: string,
): Promise<void> {
  await tx.delete(watchers).where(and(eq(watchers.pageId, pageId), eq(watchers.userId, userId)));
}

export async function isWatchingPage(
  db: Database,
  pageId: string,
  userId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: watchers.id })
    .from(watchers)
    .where(and(eq(watchers.pageId, pageId), eq(watchers.userId, userId)))
    .limit(1);

  return Boolean(row);
}

export async function notifyPageWatchers(
  tx: Transaction,
  input: {
    pageId: string;
    actorId: string;
    type: string;
    payload?: Record<string, unknown>;
  },
): Promise<number> {
  const rows = await tx
    .select({ userId: watchers.userId })
    .from(watchers)
    .where(eq(watchers.pageId, input.pageId));

  const recipients = [...new Set(rows.map((row) => row.userId))].filter(
    (userId) => userId !== input.actorId,
  );

  if (recipients.length === 0) {
    return 0;
  }

  await tx.insert(notifications).values(
    recipients.map((userId) => ({
      id: newId(),
      userId,
      type: input.type,
      actorId: input.actorId,
      pageId: input.pageId,
      payload: input.payload ?? {},
    })),
  );

  return recipients.length;
}

export async function listNotifications(
  db: Database,
  input: { userId: string; unreadOnly?: boolean; limit?: number },
) {
  const conditions = [eq(notifications.userId, input.userId)];
  if (input.unreadOnly) {
    conditions.push(isNull(notifications.readAt));
  }
  const preferences = await getNotificationPreferences(db, input.userId);
  const disabledTypes = disabledInAppNotificationTypes(preferences);
  if (disabledTypes.length > 0) {
    conditions.push(notInArray(notifications.type, disabledTypes));
  }

  const actor = users;
  return db
    .select({
      id: notifications.id,
      type: notifications.type,
      payload: notifications.payload,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
      issueId: notifications.issueId,
      issueNumber: issues.number,
      projectKey: projects.key,
      pageId: notifications.pageId,
      pageTitle: pages.title,
      spaceKey: spaces.key,
      actorId: actor.id,
      actorName: actor.name,
    })
    .from(notifications)
    .leftJoin(issues, eq(notifications.issueId, issues.id))
    .leftJoin(projects, eq(issues.projectId, projects.id))
    .leftJoin(pages, eq(notifications.pageId, pages.id))
    .leftJoin(spaces, eq(pages.spaceId, spaces.id))
    .leftJoin(actor, eq(notifications.actorId, actor.id))
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt))
    .limit(Math.min(input.limit ?? 50, 100));
}

export async function unreadNotificationCount(db: Database, userId: string): Promise<number> {
  const preferences = await getNotificationPreferences(db, userId);
  const disabledTypes = disabledInAppNotificationTypes(preferences);
  const conditions = [eq(notifications.userId, userId), isNull(notifications.readAt)];
  if (disabledTypes.length > 0) {
    conditions.push(notInArray(notifications.type, disabledTypes));
  }

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(...conditions));

  return row?.count ?? 0;
}

export async function markNotificationRead(
  tx: Transaction,
  input: { notificationId: string; userId: string },
): Promise<void> {
  const [updated] = await tx
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, input.notificationId), eq(notifications.userId, input.userId)))
    .returning({ id: notifications.id });

  if (!updated) {
    throw new AppError("NOT_FOUND", "Notification not found");
  }
}

export async function markAllNotificationsRead(tx: Transaction, userId: string): Promise<number> {
  const rows = await tx
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });

  return rows.length;
}

export async function notifyUser(
  tx: Transaction,
  input: {
    userId: string;
    actorId: string;
    issueId: string;
    type: string;
    payload?: Record<string, unknown>;
  },
): Promise<void> {
  if (input.userId === input.actorId) {
    return;
  }

  await tx.insert(notifications).values({
    id: newId(),
    userId: input.userId,
    type: input.type,
    actorId: input.actorId,
    issueId: input.issueId,
    payload: input.payload ?? {},
  });
}
