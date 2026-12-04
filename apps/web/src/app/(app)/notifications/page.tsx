"use client";

import { Avatar, Button, EmptyState, PageHeader } from "@app/ui";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LoadingOverlay } from "@/components/loading-overlay";
import { trpc } from "@/lib/trpc";

type NotificationRow = Awaited<ReturnType<typeof trpc.notifications.list.query>>[number];

function relativeTime(iso: string, locale: string): string {
  const seconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const abs = Math.abs(seconds);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (abs < 60) {
    return rtf.format(seconds, "second");
  }
  if (abs < 3600) {
    return rtf.format(Math.round(seconds / 60), "minute");
  }
  if (abs < 86400) {
    return rtf.format(Math.round(seconds / 3600), "hour");
  }
  if (abs < 30 * 86400) {
    return rtf.format(Math.round(seconds / 86400), "day");
  }
  return new Date(iso).toLocaleDateString(locale);
}

export default function NotificationsPage() {
  const t = useTranslations("notifications");
  const nav = useTranslations("nav");
  const locale = useLocale();
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | "unread" | "mentions" | "assigned">("all");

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

  const unreadCount = useMemo(() => rows.filter((row) => !row.readAt).length, [rows]);
  const visible = rows.filter((row) => {
    if (tab === "unread") {
      return !row.readAt;
    }
    if (tab === "mentions") {
      return row.type.includes("mention");
    }
    if (tab === "assigned") {
      return row.type === "issue_assigned";
    }
    return true;
  });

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
      <PageHeader
        actions={
          <button className="btn btn--sm" onClick={() => void markAllRead()} type="button">
            {t("markAllRead")}
          </button>
        }
        description={unreadCount > 0 ? t("unreadCount", { count: unreadCount }) : t("subtitle")}
        title={t("title")}
      />

      <fieldset
        aria-label={t("title")}
        className="segmented"
        style={{ marginBottom: "var(--space-4)" }}
      >
        <button aria-pressed={tab === "all"} onClick={() => setTab("all")} type="button">
          {t("filterAll")}
        </button>
        <button aria-pressed={tab === "unread"} onClick={() => setTab("unread")} type="button">
          {t("unread")}
          {unreadCount > 0 ? <span className="count-pill">{unreadCount}</span> : null}
        </button>
        <button aria-pressed={tab === "mentions"} onClick={() => setTab("mentions")} type="button">
          {t("mentions")}
        </button>
        <button aria-pressed={tab === "assigned"} onClick={() => setTab("assigned")} type="button">
          {t("assigned")}
        </button>
      </fieldset>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
      {loading ? <LoadingOverlay label={t("loading")} /> : null}

      {!loading && visible.length === 0 ? (
        <EmptyState
          action={
            tab !== "all" ? (
              <Button onClick={() => setTab("all")} variant="secondary">
                {t("filterAll")}
              </Button>
            ) : (
              <Button asChild variant="secondary">
                <Link href="/">{nav("home")}</Link>
              </Button>
            )
          }
          description={t("subtitle")}
          title={t("noNotifications")}
        />
      ) : null}

      {!loading && visible.length > 0 ? (
        <div className="list">
          {visible.map((row) => {
            const unread = !row.readAt;
            const excerpt =
              typeof row.payload === "object" &&
              row.payload !== null &&
              "excerpt" in row.payload &&
              typeof row.payload.excerpt === "string"
                ? row.payload.excerpt
                : null;

            return (
              <div className={unread ? "list-row notification-unread" : "list-row"} key={row.id}>
                <div className="row" style={{ minWidth: 0 }}>
                  <span style={{ width: "var(--space-2)" }} aria-hidden="true">
                    {unread ? <span className="dot" style={{ color: "var(--accent)" }} /> : null}
                  </span>
                  {row.actorId ? (
                    <Avatar name={row.actorName ?? ""} size="sm" userId={row.actorId} />
                  ) : null}
                  {row.actorName ? <strong>{row.actorName}</strong> : null}
                  <span className="badge">{row.type.replaceAll("_", " ")}</span>
                  {row.projectKey && row.issueNumber ? (
                    <Link
                      className="mono subtle"
                      href={`/p/${row.projectKey}/list?issue=${row.issueId}`}
                    >
                      {row.projectKey}-{row.issueNumber}
                    </Link>
                  ) : null}
                  {row.pageId && row.spaceKey && row.pageTitle ? (
                    <Link className="subtle" href={`/s/${row.spaceKey}/${row.pageId}`}>
                      {row.pageTitle}
                    </Link>
                  ) : null}
                  {excerpt ? <span className="subtle">{excerpt}</span> : null}
                  <span className="subtle" style={{ marginLeft: "auto", whiteSpace: "nowrap" }}>
                    {relativeTime(row.createdAt, locale)}
                  </span>
                  {!unread ? null : (
                    <button
                      className="btn btn--ghost btn--sm"
                      onClick={() => void markRead(row.id)}
                      type="button"
                    >
                      {t("markRead")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
