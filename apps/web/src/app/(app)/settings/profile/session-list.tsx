"use client";

import { Badge, Button } from "@app/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type SessionRow = {
  id: string;
  current: boolean;
  userAgent: string | null;
  ip: string | null;
  lastSeenAt: string;
  createdAt: string;
};

export function SessionList({ sessions }: { sessions: SessionRow[] }) {
  const t = useTranslations("profile");
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function revoke(id: string) {
    setPending(id);
    setMessage(null);

    try {
      await trpc.auth.revokeSession.mutate({ id });
      setMessage(t("signedOut"));
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  async function revokeAll() {
    setPending("all");
    setMessage(null);

    try {
      await trpc.auth.logoutAll.mutate();
      setMessage(t("signedOutEverywhere"));
      router.refresh();
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="mt-[var(--space-5)]">
      <div className="list">
        {sessions.map((session) => (
          <div
            className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
            key={session.id}
          >
            <div className="flex flex-col gap-[var(--space-4)]" style={{ gap: "var(--space-1)" }}>
              <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                <strong>{session.userAgent ?? "—"}</strong>
                {session.current ? <Badge variant="success">{t("current")}</Badge> : null}
              </div>
              <span className="text-fg-subtle">
                {t("lastSeen", { date: session.lastSeenAt })}
                {session.ip ? ` · ${session.ip}` : ""}
              </span>
            </div>
            <Button
              disabled={pending !== null}
              onClick={() => void revoke(session.id)}
              size="sm"
              type="button"
              variant="secondary"
            >
              {t("signOut")}
            </Button>
          </div>
        ))}
      </div>

      {sessions.length === 0 ? (
        <p className="m-0 mt-[var(--space-2)] mb-[var(--space-4)] text-[length:var(--text-sm)] text-fg-muted">
          {t("noSessions")}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-5)] justify-between">
        <Button
          disabled={pending !== null}
          onClick={() => void revokeAll()}
          type="button"
          variant="secondary"
        >
          {t("signOutAll")}
        </Button>
        {message ? (
          <Badge role="status" variant="success">
            {message}
          </Badge>
        ) : null}
      </div>
    </div>
  );
}
