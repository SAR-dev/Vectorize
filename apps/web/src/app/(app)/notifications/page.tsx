"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

type NotificationRow = Awaited<ReturnType<typeof trpc.notifications.list.query>>[number];

export default function NotificationsPage() {
  const t = useTranslations("notifications");
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      setRows(await trpc.notifications.list.query({ limit: 100 }));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("signedOut"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markRead(id: string) {
    await trpc.notifications.markRead.mutate({ notificationId: id });
    setRows((current) =>
      current.map((row) => (row.id === id ? { ...row, readAt: new Date().toISOString() } : row)),
    );
  }

  async function markAllRead() {
    await trpc.notifications.markAllRead.mutate();
    setRows((current) =>
      current.map((row) => ({ ...row, readAt: row.readAt ?? new Date().toISOString() })),
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">{t("title")}</h1>
          <p className="sub">{t("subtitle")}</p>
        </div>
        <button className="btn btn--sm" onClick={() => void markAllRead()} type="button">
          {t("markAllRead")}
        </button>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <p className="subtle">{t("loading")}</p> : null}

      {!loading && rows.length === 0 ? (
        <div className="empty">
          <strong>{t("noNotifications")}</strong>
        </div>
      ) : (
        <div className="list">
          {rows.map((row) => {
            const excerpt =
              typeof row.payload === "object" &&
              row.payload !== null &&
              "excerpt" in row.payload &&
              typeof row.payload.excerpt === "string"
                ? row.payload.excerpt
                : null;

            return (
              <div
                className={row.readAt ? "list-row" : "list-row notification-unread"}
                key={row.id}
              >
                <div className="row">
                  <span className="badge">{row.type.replaceAll("_", " ")}</span>
                  {row.projectKey && row.issueNumber ? (
                    <span className="mono subtle">
                      {row.projectKey}-{row.issueNumber}
                    </span>
                  ) : null}
                  {row.pageId && row.spaceKey && row.pageTitle ? (
                    <Link className="subtle" href={`/s/${row.spaceKey}/${row.pageId}`}>
                      {row.pageTitle}
                    </Link>
                  ) : null}
                  <span>{excerpt ?? row.actorName ?? ""}</span>
                </div>
                <div className="row">
                  <span className="subtle">{row.createdAt.slice(0, 16).replace("T", " ")}</span>
                  {!row.readAt ? (
                    <button
                      className="btn btn--ghost btn--sm"
                      onClick={() => void markRead(row.id)}
                      type="button"
                    >
                      {t("markRead")}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
