"use client";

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
    <div style={{ marginTop: "var(--space-5)" }}>
      <div className="list">
        {sessions.map((session) => (
          <div className="list-row" key={session.id}>
            <div className="stack" style={{ gap: "var(--space-1)" }}>
              <div className="row">
                <strong>{session.userAgent ?? "—"}</strong>
                {session.current ? (
                  <span className="badge badge--success">{t("current")}</span>
                ) : null}
              </div>
              <span className="subtle">
                {t("lastSeen", { date: session.lastSeenAt })}
                {session.ip ? ` · ${session.ip}` : ""}
              </span>
            </div>
            <button
              className="btn btn--sm"
              disabled={pending !== null}
              onClick={() => void revoke(session.id)}
              type="button"
            >
              {t("signOut")}
            </button>
          </div>
        ))}
      </div>

      {sessions.length === 0 ? <p className="card-copy">{t("noSessions")}</p> : null}

      <div className="row" style={{ marginTop: "var(--space-5)", justifyContent: "space-between" }}>
        <button
          className="btn"
          disabled={pending !== null}
          onClick={() => void revokeAll()}
          type="button"
        >
          {t("signOutAll")}
        </button>
        {message ? (
          <span className="badge badge--success" role="status">
            {message}
          </span>
        ) : null}
      </div>
    </div>
  );
}
