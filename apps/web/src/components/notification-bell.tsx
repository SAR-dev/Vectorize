"use client";

import { IconButton } from "@app/ui";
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
    <div className="relative">
      <IconButton asChild label={t("title")} variant="ghost">
        <Link href="/notifications">
          <Bell aria-hidden="true" />
        </Link>
      </IconButton>
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-[var(--space-1)] -top-[var(--space-1)] flex h-[var(--space-6)] min-w-[var(--space-6)] items-center justify-center rounded-full bg-accent px-[var(--space-1)] text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] leading-none text-on-accent"
        >
          {count > 9 ? "9+" : count}
        </span>
      ) : null}
    </div>
  );
}
