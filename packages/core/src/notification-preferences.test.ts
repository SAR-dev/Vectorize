import { describe, expect, it } from "vitest";
import {
  defaultNotificationPreferences,
  disabledInAppNotificationTypes,
  emailModeForNotificationTypes,
  normalizeNotificationPreferences,
  notificationPrefForType,
} from "./notification-preferences";

describe("notification preferences", () => {
  it("defaults assigned and mentions to instant email and the rest to digest", () => {
    const prefs = defaultNotificationPreferences();
    expect(prefs.assigned).toEqual({ inApp: true, email: "instant" });
    expect(prefs.mentioned).toEqual({ inApp: true, email: "instant" });
    expect(prefs.comment.email).toBe("digest");
    expect(prefs.pageEdited.email).toBe("digest");
  });

  it("normalizes partial and invalid stored values without dropping other prefs", () => {
    const prefs = normalizeNotificationPreferences({
      locale: "ja",
      notifications: {
        assigned: { inApp: false, email: "off" },
        comment: { inApp: "yes", email: "sometimes" },
      },
    });

    expect(prefs.assigned).toEqual({ inApp: false, email: "off" });
    expect(prefs.comment).toEqual({ inApp: true, email: "digest" });
    expect(prefs.pageEdited).toEqual({ inApp: true, email: "digest" });
  });

  it("maps notification types to events and email modes", () => {
    const prefs = defaultNotificationPreferences();
    expect(notificationPrefForType(prefs, "issue_assigned").email).toBe("instant");
    expect(notificationPrefForType(prefs, "issue_status_changed").email).toBe("digest");
    expect(notificationPrefForType(prefs, "page.edited").email).toBe("digest");
    expect(emailModeForNotificationTypes(prefs, ["issue_status_changed"])).toBe("digest");
    expect(emailModeForNotificationTypes(prefs, ["issue_status_changed", "issue_assigned"])).toBe(
      "instant",
    );

    const off = normalizeNotificationPreferences({
      notifications: { comment: { inApp: false, email: "off" } },
    });
    expect(disabledInAppNotificationTypes(off)).toContain("comment_added");
    expect(emailModeForNotificationTypes(off, ["comment_added"])).toBe("off");
  });
});
