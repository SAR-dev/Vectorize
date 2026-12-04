import { createHmac, timingSafeEqual } from "node:crypto";
import { users } from "@app/db";
import { eq } from "drizzle-orm";
import { NOTIFICATION_EVENTS, normalizeNotificationPreferences } from "./notification-preferences";
import type { Transaction } from "./transaction";

function signature(userId: string, secret: string): string {
  return createHmac("sha256", secret).update(`unsubscribe:${userId}`).digest("base64url");
}

export function createUnsubscribeToken(userId: string, secret: string): string {
  return `${userId}.${signature(userId, secret)}`;
}

export function verifyUnsubscribeToken(token: string, secret: string): string | null {
  const separator = token.lastIndexOf(".");
  if (separator <= 0) {
    return null;
  }

  const userId = token.slice(0, separator);
  const provided = token.slice(separator + 1);
  const expected = signature(userId, secret);

  try {
    const left = Buffer.from(provided);
    const right = Buffer.from(expected);
    if (left.length !== right.length || !timingSafeEqual(left, right)) {
      return null;
    }
  } catch {
    return null;
  }

  return userId;
}

export async function disableEmailNotifications(tx: Transaction, userId: string): Promise<void> {
  const [row] = await tx
    .select({ prefs: users.prefs })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  const existing = row?.prefs ?? {};
  const preferences = normalizeNotificationPreferences(existing);
  for (const event of NOTIFICATION_EVENTS) {
    preferences[event] = { ...preferences[event], email: "off" };
  }

  await tx
    .update(users)
    .set({
      prefs: {
        ...existing,
        notifications: preferences,
      },
    })
    .where(eq(users.id, userId));
}

export function unsubscribeUrl(appUrl: string, userId: string, secret: string): string {
  return `${appUrl.replace(/\/$/, "")}/api/unsubscribe?token=${encodeURIComponent(
    createUnsubscribeToken(userId, secret),
  )}`;
}
