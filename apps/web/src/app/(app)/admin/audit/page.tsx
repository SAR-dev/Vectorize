import { listAuditEvents } from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { AuditList } from "./audit-list";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const auth = await getSessionAuth();
  if (!auth?.user.isAdmin) notFound();
  const [events, t] = await Promise.all([
    listAuditEvents(getDb(), { limit: 100 }),
    getTranslations("audit"),
  ]);

  return (
    <>
      <PageHeader description={t("subtitle")} eyebrow="Admin" title={t("title")} />
      <AuditList
        events={events.map((event) => ({
          ...event,
          createdAt: event.createdAt.toISOString(),
        }))}
      />
    </>
  );
}
