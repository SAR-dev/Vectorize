"use client";

import { Badge, Button, Card, CardDescription, CardTitle, Checkbox, Select } from "@app/ui";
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
    <Card className="col-span-full p-[var(--space-6)]">
      <CardTitle>{t("notificationsTitle")}</CardTitle>
      <CardDescription className="mb-[var(--space-4)]">{t("notificationsCopy")}</CardDescription>

      {notice ? (
        <Badge role="status" variant="success">
          {notice}
        </Badge>
      ) : null}
      {error ? (
        <p
          className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
        {EVENTS.map((event) => (
          <div
            className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
            key={event.key}
          >
            <div>
              <strong>{t(event.label)}</strong>
              <p className="m-0 text-fg-subtle">{t(event.copy)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-[var(--space-3)]">
              <label
                className="flex flex-wrap items-center gap-[var(--space-3)]"
                htmlFor={`in-app-${event.key}`}
              >
                <Checkbox
                  aria-label={`${t("prefInApp")}: ${t(event.label)}`}
                  checked={preferences[event.key].inApp}
                  id={`in-app-${event.key}`}
                  onChange={(changeEvent) =>
                    update(event.key, { inApp: changeEvent.target.checked })
                  }
                />
                <span>{t("prefInApp")}</span>
              </label>
              <Select
                aria-label={`${t("prefEmail")}: ${t(event.label)}`}
                className="min-w-0 w-auto"
                onChange={(changeEvent) =>
                  update(event.key, { email: changeEvent.target.value as EmailMode })
                }
                value={preferences[event.key].email}
              >
                <option value="instant">{t("prefInstant")}</option>
                <option value="digest">{t("prefDigest")}</option>
                <option value="off">{t("prefOff")}</option>
              </Select>
            </div>
          </div>
        ))}
      </div>

      <Button
        className="mt-[var(--space-4)]"
        disabled={pending}
        onClick={() => void save()}
        type="button"
        variant="primary"
      >
        {t("prefSave")}
      </Button>
    </Card>
  );
}
