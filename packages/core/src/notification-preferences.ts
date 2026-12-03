import { type Database, users } from "@app/db";
import { eq } from "drizzle-orm";
import type { Transaction } from "./transaction";

export type NotificationEvent =
  | "assigned"
  | "mentioned"
  | "comment"
  | "issueUpdated"
  | "pageEdited";

export type EmailMode = "instant" | "digest" | "off";

export type NotificationPreference = {
  inApp: boolean;
  email: EmailMode;
};

export type NotificationPreferences = Record<NotificationEvent, NotificationPreference>;

export const NOTIFICATION_EVENTS: NotificationEvent[] = [
  "assigned",
  "mentioned",
  "comment",
  "issueUpdated",
  "pageEdited",
];

const DEFAULT_PREFERENCES: NotificationPreferences = {
  assigned: { inApp: true, email: "instant" },
  mentioned: { inApp: true, email: "instant" },
  comment: { inApp: true, email: "digest" },
  issueUpdated: { inApp: true, email: "digest" },
  pageEdited: { inApp: true, email: "digest" },
};

function isEmailMode(value: unknown): value is EmailMode {
  return value === "instant" || value === "digest" || value === "off";
}

export function defaultNotificationPreferences(): NotificationPreferences {
  return structuredClone(DEFAULT_PREFERENCES);
}

export function normalizeNotificationPreferences(value: unknown): NotificationPreferences {
  const source =
    typeof value === "object" && value !== null
      ? ((value as Record<string, unknown>).notifications as Record<string, unknown> | undefined)
      : undefined;
  const result = defaultNotificationPreferences();

  if (!source || typeof source !== "object") {
    return result;
  }

  for (const event of NOTIFICATION_EVENTS) {
    const candidate = source[event];
    if (!candidate || typeof candidate !== "object") {
      continue;
    }

    const row = candidate as Record<string, unknown>;
    result[event] = {
      inApp: typeof row.inApp === "boolean" ? row.inApp : result[event].inApp,
      email: isEmailMode(row.email) ? row.email : result[event].email,
    };
  }

  return result;
}

export async function getNotificationPreferences(
  db: Database,
  userId: string,
): Promise<NotificationPreferences> {
  const [row] = await db
    .select({ prefs: users.prefs })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return normalizeNotificationPreferences(row?.prefs);
}

export async function updateNotificationPreferences(
  tx: Transaction,
  input: { userId: string; preferences: NotificationPreferences },
): Promise<NotificationPreferences> {
  const [row] = await tx
    .select({ prefs: users.prefs })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);

  const existing = row?.prefs ?? {};
  const next = {
    ...existing,
    notifications: input.preferences,
  };

  await tx.update(users).set({ prefs: next }).where(eq(users.id, input.userId));

  return normalizeNotificationPreferences(next);
}

export function notificationEventForType(type: string): NotificationEvent {
  if (type === "issue_assigned") {
    return "assigned";
  }
  if (type === "comment_added") {
    return "comment";
  }
  if (type === "page.edited") {
    return "pageEdited";
  }
  return "issueUpdated";
}

export function notificationPrefForType(
  preferences: NotificationPreferences,
  type: string,
): NotificationPreference {
  return preferences[notificationEventForType(type)];
}

export function disabledInAppNotificationTypes(preferences: NotificationPreferences): string[] {
  const disabled = new Set<string>();

  for (const event of NOTIFICATION_EVENTS) {
    if (!preferences[event].inApp) {
      for (const type of notificationTypesForEvent(event)) {
        disabled.add(type);
      }
    }
  }

  return [...disabled];
}

export function notificationTypesForEvent(event: NotificationEvent): string[] {
  switch (event) {
    case "assigned":
      return ["issue_assigned"];
    case "mentioned":
      return ["issue_mentioned", "page_mentioned", "comment_mentioned"];
    case "comment":
      return ["comment_added", "page_comment_added"];
    case "pageEdited":
      return ["page.edited"];
    case "issueUpdated":
      return [
        "issue_updated",
        "issue_status_changed",
        "status_changed",
        "issue_moved",
        "issue_deleted",
        "issue_restored",
        "issue_link_added",
        "issue_link_removed",
      ];
  }
}

export function emailModeForNotificationTypes(
  preferences: NotificationPreferences,
  types: string[],
): EmailMode {
  const modes = new Set(types.map((type) => notificationPrefForType(preferences, type).email));
  if (modes.has("instant")) {
    return "instant";
  }
  if (modes.has("digest")) {
    return "digest";
  }
  return "off";
}
