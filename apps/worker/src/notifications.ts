import type { Env } from "@app/config";
import {
  emailModeForNotificationTypes,
  normalizeNotificationPreferences,
  unsubscribeUrl,
} from "@app/core";
import { type Database, issues, notifications, pages, projects, spaces, users } from "@app/db";
import { and, eq, inArray, isNotNull, isNull, lte, or } from "drizzle-orm";
import { createTransport, type Transporter } from "nodemailer";

type PendingNotification = {
  id: string;
  userId: string;
  issueId: string | null;
  pageId: string | null;
  type: string;
  createdAt: Date;
  email: string;
  name: string;
  locale: "en" | "ja" | null;
  issueNumber: number | null;
  issueTitle: string | null;
  projectKey: string | null;
  pageTitle: string | null;
  spaceKey: string | null;
  prefs: Record<string, unknown>;
};

let transporter: Transporter | null = null;
let emailTickInFlight = false;
const EMAIL_BATCH_LIMIT = 200;

export async function sendCoalescedNotifications(
  db: Database,
  env: Env,
  now = new Date(),
): Promise<number> {
  if (emailTickInFlight) {
    return 0;
  }
  emailTickInFlight = true;
  try {
    return await sendCoalescedNotificationsOnce(db, env, now);
  } finally {
    emailTickInFlight = false;
  }
}

async function sendCoalescedNotificationsOnce(db: Database, env: Env, now: Date): Promise<number> {
  const cutoff = new Date(now.getTime() - 60_000);
  const rows = await db
    .select({
      id: notifications.id,
      userId: notifications.userId,
      issueId: notifications.issueId,
      pageId: notifications.pageId,
      type: notifications.type,
      createdAt: notifications.createdAt,
      email: users.email,
      name: users.name,
      locale: users.locale,
      issueNumber: issues.number,
      issueTitle: issues.title,
      projectKey: projects.key,
      pageTitle: pages.title,
      spaceKey: spaces.key,
      prefs: users.prefs,
    })
    .from(notifications)
    .innerJoin(users, eq(notifications.userId, users.id))
    .leftJoin(issues, eq(notifications.issueId, issues.id))
    .leftJoin(projects, eq(issues.projectId, projects.id))
    .leftJoin(pages, eq(notifications.pageId, pages.id))
    .leftJoin(spaces, eq(pages.spaceId, spaces.id))
    .where(
      and(
        or(isNotNull(notifications.issueId), isNotNull(notifications.pageId)),
        isNull(notifications.emailedAt),
        lte(notifications.createdAt, cutoff),
      ),
    )
    .limit(EMAIL_BATCH_LIMIT);

  const groups = new Map<string, PendingNotification[]>();
  for (const row of rows) {
    const resourceId = row.issueId ?? row.pageId;
    if (!resourceId) {
      continue;
    }
    const key = `${row.userId}:${row.issueId ? "issue" : "page"}:${resourceId}`;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  let sent = 0;

  for (const group of groups.values()) {
    const first = group[0];
    if (!first) {
      continue;
    }

    try {
      const emailMode = emailModeForNotificationTypes(
        normalizeNotificationPreferences(first.prefs),
        [...new Set(group.map((row) => row.type))],
      );

      if (emailMode === "off") {
        await markEmailed(db, group, now);
        continue;
      }

      if (emailMode === "digest") {
        // Leave the row pending for the daily digest instead of sending immediately.
        continue;
      }

      const unsubscribe = unsubscribeUrl(env.APP_URL, first.userId, env.APP_SECRET);

      const isPage = first.issueId === null && first.pageId !== null;
      if (
        isPage
          ? !first.pageTitle || !first.spaceKey
          : !first.projectKey || first.issueNumber === null || !first.issueTitle
      ) {
        await markEmailed(db, group, now);
        continue;
      }

      const japanese = first.locale === "ja";
      const label = isPage
        ? `[${first.spaceKey}] ${first.pageTitle}`
        : `[${first.projectKey}-${first.issueNumber}] ${first.issueTitle}`;
      const subject = label;
      const changes = [...new Set(group.map((row) => row.type.replaceAll("_", " ")))];
      const url = isPage
        ? `${env.APP_URL}/s/${first.spaceKey}/${first.pageId}`
        : `${env.APP_URL}/p/${first.projectKey}/list`;
      const text = japanese
        ? `${first.name} さん\n\n${label} に ${group.length} 件の更新があります:\n${changes
            .map((change) => `- ${change}`)
            .join("\n")}\n\n確認: ${url}\n\nメール通知を停止: ${unsubscribe}`
        : `${first.name},\n\n${label} has ${group.length} update(s):\n${changes
            .map((change) => `- ${change}`)
            .join("\n")}\n\nView: ${url}\n\nTurn off email notifications: ${unsubscribe}`;

      if (env.MAIL_DEV_LOG) {
        console.info(`[mail:dev] to=${first.email}\nSubject: ${subject}\n\n${text}`);
      } else {
        if (!env.SMTP_URL) {
          console.error("[mail] SMTP_URL is required when MAIL_DEV_LOG is false");
          continue;
        }

        if (!transporter) {
          transporter = createTransport(env.SMTP_URL);
        }

        await transporter.sendMail({
          from: env.MAIL_FROM,
          to: first.email,
          subject,
          text,
        });
      }

      await markEmailed(db, group, now);
      sent += 1;
    } catch (error) {
      // One bad recipient must not starve the rest of the queue. Leave the rows pending so a
      // transient SMTP failure is retried on the next tick.
      console.error(`[mail] notification delivery failed for ${first.userId}`, error);
    }
  }

  return sent;
}

export async function sendNotificationDigests(
  db: Database,
  env: Env,
  now = new Date(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - 12 * 60 * 60 * 1000);
  const rows = await db
    .select({
      id: notifications.id,
      userId: notifications.userId,
      issueId: notifications.issueId,
      pageId: notifications.pageId,
      type: notifications.type,
      createdAt: notifications.createdAt,
      email: users.email,
      name: users.name,
      locale: users.locale,
      issueNumber: issues.number,
      issueTitle: issues.title,
      projectKey: projects.key,
      pageTitle: pages.title,
      spaceKey: spaces.key,
      prefs: users.prefs,
    })
    .from(notifications)
    .innerJoin(users, eq(notifications.userId, users.id))
    .leftJoin(issues, eq(notifications.issueId, issues.id))
    .leftJoin(projects, eq(issues.projectId, projects.id))
    .leftJoin(pages, eq(notifications.pageId, pages.id))
    .leftJoin(spaces, eq(pages.spaceId, spaces.id))
    .where(
      and(
        or(isNotNull(notifications.issueId), isNotNull(notifications.pageId)),
        isNull(notifications.emailedAt),
        lte(notifications.createdAt, cutoff),
      ),
    )
    .limit(500);

  const byUser = new Map<string, PendingNotification[]>();
  for (const row of rows) {
    byUser.set(row.userId, [...(byUser.get(row.userId) ?? []), row]);
  }

  let sent = 0;

  for (const group of byUser.values()) {
    const first = group[0];
    if (!first) {
      continue;
    }

    try {
      const preferences = normalizeNotificationPreferences(first.prefs);
      const mode = emailModeForNotificationTypes(preferences, [
        ...new Set(group.map((row) => row.type)),
      ]);

      if (mode === "off") {
        await markEmailed(db, group, now);
        continue;
      }

      const japanese = first.locale === "ja";
      const lines = group.slice(0, 20).map((row) => {
        const label = row.issueId
          ? `[${row.projectKey ?? "?"}-${row.issueNumber ?? "?"}] ${row.issueTitle ?? ""}`
          : `[${row.spaceKey ?? "?"}] ${row.pageTitle ?? ""}`;
        return `- ${label} · ${row.type.replaceAll("_", " ")}`;
      });
      const unsubscribe = unsubscribeUrl(env.APP_URL, first.userId, env.APP_SECRET);
      const subject = japanese
        ? `[Vectorize] 通知ダイジェスト — ${group.length} 件`
        : `[Vectorize] Notification digest — ${group.length} update(s)`;
      const text = japanese
        ? `${first.name} さん\n\n保留中の通知 ${group.length} 件:\n${lines.join(
            "\n",
          )}\n\n確認: ${env.APP_URL}/notifications\n\nメール通知を停止: ${unsubscribe}`
        : `${first.name},\n\nYou have ${group.length} pending update(s):\n${lines.join(
            "\n",
          )}\n\nView: ${env.APP_URL}/notifications\n\nTurn off email notifications: ${unsubscribe}`;

      if (env.MAIL_DEV_LOG) {
        console.info(`[mail:digest] to=${first.email}\nSubject: ${subject}\n\n${text}`);
      } else {
        if (!env.SMTP_URL) {
          console.error("[mail:digest] SMTP_URL is required when MAIL_DEV_LOG is false");
          continue;
        }
        if (!transporter) {
          transporter = createTransport(env.SMTP_URL);
        }
        await transporter.sendMail({ from: env.MAIL_FROM, to: first.email, subject, text });
      }

      await markEmailed(db, group, now);
      sent += 1;
    } catch (error) {
      console.error(`[mail:digest] notification digest failed for ${first.userId}`, error);
    }
  }

  return sent;
}

async function markEmailed(db: Database, group: PendingNotification[], now: Date): Promise<void> {
  await db
    .update(notifications)
    .set({ emailedAt: now })
    .where(
      inArray(
        notifications.id,
        group.map((row) => row.id),
      ),
    );
}
