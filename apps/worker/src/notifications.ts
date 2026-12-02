import type { Env } from "@app/config";
import { emailModeForNotificationTypes, normalizeNotificationPreferences } from "@app/core";
import { type Database, issues, notifications, projects, users } from "@app/db";
import { and, eq, inArray, isNotNull, isNull, lte } from "drizzle-orm";
import { createTransport, type Transporter } from "nodemailer";

type PendingNotification = {
  id: string;
  userId: string;
  issueId: string | null;
  type: string;
  createdAt: Date;
  email: string;
  name: string;
  locale: "en" | "ja" | null;
  issueNumber: number | null;
  issueTitle: string | null;
  projectKey: string | null;
  prefs: Record<string, unknown>;
};

let transporter: Transporter | null = null;

export async function sendCoalescedNotifications(
  db: Database,
  env: Env,
  now = new Date(),
): Promise<number> {
  const cutoff = new Date(now.getTime() - 60_000);
  const rows = await db
    .select({
      id: notifications.id,
      userId: notifications.userId,
      issueId: notifications.issueId,
      type: notifications.type,
      createdAt: notifications.createdAt,
      email: users.email,
      name: users.name,
      locale: users.locale,
      issueNumber: issues.number,
      issueTitle: issues.title,
      projectKey: projects.key,
      prefs: users.prefs,
    })
    .from(notifications)
    .innerJoin(users, eq(notifications.userId, users.id))
    .leftJoin(issues, eq(notifications.issueId, issues.id))
    .leftJoin(projects, eq(issues.projectId, projects.id))
    .where(
      and(
        isNotNull(notifications.issueId),
        isNull(notifications.emailedAt),
        lte(notifications.createdAt, cutoff),
      ),
    );

  const groups = new Map<string, PendingNotification[]>();
  for (const row of rows) {
    if (!row.issueId) {
      continue;
    }
    const key = `${row.userId}:${row.issueId}`;
    const group = groups.get(key) ?? [];
    group.push(row);
    groups.set(key, group);
  }

  let sent = 0;

  for (const group of groups.values()) {
    const first = group[0];
    if (!first?.projectKey || first.issueNumber === null || !first.issueTitle) {
      continue;
    }

    const emailMode = emailModeForNotificationTypes(normalizeNotificationPreferences(first.prefs), [
      ...new Set(group.map((row) => row.type)),
    ]);

    if (emailMode !== "instant") {
      await db
        .update(notifications)
        .set({ emailedAt: now })
        .where(
          inArray(
            notifications.id,
            group.map((row) => row.id),
          ),
        );
      continue;
    }

    const japanese = first.locale === "ja";
    const key = `${first.projectKey}-${first.issueNumber}`;
    const subject = japanese ? `[${key}] ${first.issueTitle}` : `[${key}] ${first.issueTitle}`;
    const changes = [...new Set(group.map((row) => row.type.replaceAll("_", " ")))];
    const text = japanese
      ? `${first.name} さん\n\n${key} に ${group.length} 件の更新があります:\n${changes
          .map((change) => `- ${change}`)
          .join("\n")}\n\n確認: ${env.APP_URL}/p/${first.projectKey}/list`
      : `${first.name},\n\n${key} has ${group.length} update(s):\n${changes
          .map((change) => `- ${change}`)
          .join("\n")}\n\nView: ${env.APP_URL}/p/${first.projectKey}/list`;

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

    await db
      .update(notifications)
      .set({ emailedAt: now })
      .where(
        inArray(
          notifications.id,
          group.map((row) => row.id),
        ),
      );
    sent += 1;
  }

  return sent;
}
