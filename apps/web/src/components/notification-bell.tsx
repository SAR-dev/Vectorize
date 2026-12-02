"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";

export function NotificationBell() {
  const t = useTranslations("notifications");
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;

    const load = () => {
      void trpc.notifications.unreadCount
        .query()
        .then((value) => {
          if (active) {
            setCount(value);
          }
        })
        .catch(() => undefined);
    };

    load();
    const timer = setInterval(load, 30_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <Link aria-label={t("title")} className="btn btn--ghost btn--sm" href="/notifications">
      <Bell className="nav-icon" aria-hidden="true" />
      {count > 0 ? <span className="badge badge--accent">{count}</span> : null}
    </Link>
  );
}
