"use client";

import { Badge, Card, CardContent, CardHeader, CardTitle } from "@app/ui";
import { useTranslations } from "next-intl";

type Event = {
  id: string;
  actorId: string | null;
  action: string;
  resourceType: string;
  resourceId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export function AuditList({ events }: { events: Event[] }) {
  const t = useTranslations("audit");
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("recent")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-[var(--space-2)]">
        {events.length === 0 ? (
          <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("empty")}</p>
        ) : (
          events.map((event) => (
            <div
              className="flex flex-wrap items-center gap-[var(--space-2)] border-b border-line-subtle pb-[var(--space-2)] text-[length:var(--text-sm)] last:border-0"
              key={event.id}
            >
              <Badge variant="neutral">{event.action}</Badge>
              <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
                {event.resourceType}
              </span>
              {event.resourceId ? (
                <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted">
                  {event.resourceId.slice(0, 8)}
                </span>
              ) : null}
              <span className="text-fg-subtle">{new Date(event.createdAt).toLocaleString()}</span>
              {event.actorId ? (
                <span className="text-fg-subtle">
                  {t("actor")}: {event.actorId.slice(0, 8)}
                </span>
              ) : null}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
