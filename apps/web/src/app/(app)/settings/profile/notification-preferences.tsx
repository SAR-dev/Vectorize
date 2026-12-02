"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type Preferences = Awaited<ReturnType<typeof trpc.auth.notificationPreferences.query>>;
type EventKey = keyof Preferences;
type EmailMode = Preferences[EventKey]["email"];

const EVENTS: Array<{ key: EventKey; label: string; copy: string }> = [
  { key: "assigned", label: "prefAssigned", copy: "prefAssignedCopy" },
  { key: "mentioned", label: "prefMentioned", copy: "prefMentionedCopy" },
  { key: "comment", label: "prefComment", copy: "prefCommentCopy" },
  { key: "issueUpdated", label: "prefIssueUpdated", copy: "prefIssueUpdatedCopy" },
  { key: "pageEdited", label: "prefPageEdited", copy: "prefPageEditedCopy" },
];

export function NotificationPreferences({ initial }: { initial: Preferences }) {
  const t = useTranslations("profile");
  const [preferences, setPreferences] = useState(initial);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function update(event: EventKey, patch: Partial<Preferences[EventKey]>) {
    setPreferences((current) => ({
      ...current,
      [event]: { ...current[event], ...patch },
    }));
    setNotice(null);
  }

  async function save() {
    setPending(true);
    setError(null);
    setNotice(null);

    try {
      setPreferences(await trpc.auth.updateNotificationPreferences.mutate({ preferences }));
      setNotice(t("prefSaved"));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t("prefError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="card card--wide">
      <h2 className="card-title">{t("notificationsTitle")}</h2>
      <p className="card-copy">{t("notificationsCopy")}</p>

      {notice ? (
        <p className="badge badge--success" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      <div className="stack" style={{ marginTop: "var(--space-4)" }}>
        {EVENTS.map((event) => (
          <div className="list-row" key={event.key}>
            <div>
              <strong>{t(event.label)}</strong>
              <p className="subtle" style={{ margin: 0 }}>
                {t(event.copy)}
              </p>
            </div>
            <div className="row">
              <label className="row" htmlFor={`in-app-${event.key}`}>
                <input
                  aria-label={`${t("prefInApp")}: ${t(event.label)}`}
                  checked={preferences[event.key].inApp}
                  id={`in-app-${event.key}`}
                  onChange={(changeEvent) =>
                    update(event.key, { inApp: changeEvent.target.checked })
                  }
                  type="checkbox"
                />
                <span>{t("prefInApp")}</span>
              </label>
              <select
                aria-label={`${t("prefEmail")}: ${t(event.label)}`}
                className="input"
                onChange={(changeEvent) =>
                  update(event.key, { email: changeEvent.target.value as EmailMode })
                }
                value={preferences[event.key].email}
              >
                <option value="instant">{t("prefInstant")}</option>
                <option value="digest">{t("prefDigest")}</option>
                <option value="off">{t("prefOff")}</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      <button
        className="btn btn--primary"
        disabled={pending}
        onClick={() => void save()}
        style={{ marginTop: "var(--space-4)" }}
        type="button"
      >
        {t("prefSave")}
      </button>
    </section>
  );
}
