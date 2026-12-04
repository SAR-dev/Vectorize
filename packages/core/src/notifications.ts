import {
  type Database,
  groupMembers,
  groupResourceRoles,
  issueSecurityMembers,
  issues,
  memberships,
  notifications,
  pages,
  projects,
  spaces,
  users,
  watchers,
} from "@app/db";
import {
  and,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  notInArray,
  or,
  type SQL,
  sql,
} from "drizzle-orm";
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

async function filterActiveRecipients(
  tx: Transaction,
  input:
    | { resource: "issue"; resourceId: string; userIds: string[] }
    | { resource: "page"; resourceId: string; userIds: string[] },
): Promise<string[]> {
  if (input.userIds.length === 0) {
    return [];
  }

  let resourceType: "project" | "space";
  let membershipResourceId: string | undefined;
  let defaultRole: string | null = null;

  if (input.resource === "issue") {
    const [row] = await tx
      .select({ projectId: issues.projectId, defaultRole: projects.defaultRole })
      .from(issues)
      .innerJoin(projects, eq(issues.projectId, projects.id))
      .where(eq(issues.id, input.resourceId))
      .limit(1);
    resourceType = "project";
    membershipResourceId = row?.projectId;
    defaultRole = row?.defaultRole ?? null;
  } else {
    const [row] = await tx
      .select({ spaceId: pages.spaceId, defaultRole: spaces.defaultRole })
      .from(pages)
      .innerJoin(spaces, eq(pages.spaceId, spaces.id))
      .where(eq(pages.id, input.resourceId))
      .limit(1);
    resourceType = "space";
    membershipResourceId = row?.spaceId;
    defaultRole = row?.defaultRole ?? null;
  }

  if (!membershipResourceId) {
    return [];
  }

  const visibility = defaultRole
    ? undefined
    : or(eq(users.isAdmin, true), isNotNull(memberships.id));

  const rows = await tx
    .select({ id: users.id })
    .from(users)
    .leftJoin(
      memberships,
      and(
        eq(memberships.userId, users.id),
        eq(memberships.resourceType, resourceType),
        eq(memberships.resourceId, membershipResourceId),
      ),
    )
    .where(
      and(
        inArray(users.id, input.userIds),
        eq(users.status, "active"),
        ...(visibility ? [visibility] : []),
      ),
    );

  return rows.map((row) => row.id);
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
  const candidates = [...new Set(rows.map((row) => row.userId))].filter(
    (userId) => !excluded.has(userId),
  );
  const recipients = await filterActiveRecipients(tx, {
    resource: "issue",
    resourceId: input.issueId,
    userIds: candidates,
  });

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

  const candidates = [...new Set(rows.map((row) => row.userId))].filter(
    (userId) => userId !== input.actorId,
  );
  const recipients = await filterActiveRecipients(tx, {
    resource: "page",
    resourceId: input.pageId,
    userIds: candidates,
  });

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

function notificationAccessCondition(userId: string, instanceAdmin: boolean): SQL | undefined {
  if (instanceAdmin) {
    return undefined;
  }

  return sql`(
    (${notifications.issueId} is null and ${notifications.pageId} is null)
    or (
      ${notifications.issueId} is not null
      and ${projects.id} is not null
      and (
        ${projects.defaultRole} is not null
        or exists (
          select 1 from ${memberships}
          where ${memberships.userId} = ${userId}
            and ${memberships.resourceType} = 'project'
            and ${memberships.resourceId} = ${projects.id}
        )
      )
      and (
        ${issues.securityLevelId} is null
        or ${projects.defaultRole} = 'admin'
        or exists (
          select 1 from ${issueSecurityMembers} ism
          left join ${groupMembers} igm
            on igm.group_id = ism.group_id and igm.user_id = ${userId}
          where ism.level_id = ${issues.securityLevelId}
            and (ism.user_id = ${userId} or igm.user_id is not null)
        )
        or exists (
          select 1 from ${memberships} admin_m
          where admin_m.user_id = ${userId}
            and admin_m.resource_type = 'project'
            and admin_m.resource_id = ${projects.id}
            and admin_m.role = 'admin'
        )
        or exists (
          select 1 from ${groupResourceRoles} admin_gr
          join ${groupMembers} admin_gm on admin_gm.group_id = admin_gr.group_id
          where admin_gr.resource_type = 'project'
            and admin_gr.resource_id = ${projects.id}
            and admin_gr.role = 'admin'
            and admin_gm.user_id = ${userId}
        )
      )
    )
    or (
      ${notifications.pageId} is not null
      and ${spaces.id} is not null
      and (
        ${spaces.defaultRole} is not null
        or exists (
          select 1 from ${memberships}
          where ${memberships.userId} = ${userId}
            and ${memberships.resourceType} = 'space'
            and ${memberships.resourceId} = ${spaces.id}
        )
      )
    )
  )`;
}

export async function listNotifications(
  db: Database,
  input: { userId: string; instanceAdmin?: boolean; unreadOnly?: boolean; limit?: number },
) {
  const conditions = [eq(notifications.userId, input.userId)];
  const accessCondition = notificationAccessCondition(input.userId, input.instanceAdmin ?? false);
  if (accessCondition) {
    conditions.push(accessCondition);
  }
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

export async function unreadNotificationCount(
  db: Database,
  userId: string,
  instanceAdmin = false,
): Promise<number> {
  const preferences = await getNotificationPreferences(db, userId);
  const disabledTypes = disabledInAppNotificationTypes(preferences);
  const conditions = [eq(notifications.userId, userId), isNull(notifications.readAt)];
  const accessCondition = notificationAccessCondition(userId, instanceAdmin);
  if (accessCondition) {
    conditions.push(accessCondition);
  }
  if (disabledTypes.length > 0) {
    conditions.push(notInArray(notifications.type, disabledTypes));
  }

  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .leftJoin(issues, eq(notifications.issueId, issues.id))
    .leftJoin(projects, eq(issues.projectId, projects.id))
    .leftJoin(pages, eq(notifications.pageId, pages.id))
    .leftJoin(spaces, eq(pages.spaceId, spaces.id))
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

  const recipients = await filterActiveRecipients(tx, {
    resource: "issue",
    resourceId: input.issueId,
    userIds: [input.userId],
  });
  if (recipients.length === 0) {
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
