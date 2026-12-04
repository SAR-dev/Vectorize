import {
  can,
  getProjectByKey,
  listWebhookDeliveries,
  listWebhooks,
  resolveProjectContext,
} from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { WebhookSettings } from "./webhook-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function WebhookSettingsPage({ params }: PageProps) {
  const { key } = await params;
  const auth = await getSessionAuth();
  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const project = await getProjectByKey(db, key);
  if (!project) {
    notFound();
  }

  const context = await resolveProjectContext(db, {
    projectId: project.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  if (!context || !can(context.access, "manage_webhooks")) {
    notFound();
  }

  const actor = {
    projectId: project.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  };
  const [hooks, deliveries, t] = await Promise.all([
    listWebhooks(db, actor),
    listWebhookDeliveries(db, actor),
    getTranslations("webhooks"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <WebhookSettings
        initialDeliveries={deliveries.map((delivery) => ({
          ...delivery,
          createdAt: delivery.createdAt.toISOString(),
          deliveredAt: delivery.deliveredAt?.toISOString() ?? null,
        }))}
        initialHooks={hooks.map((hook) => ({
          ...hook,
          disabledAt: hook.disabledAt?.toISOString() ?? null,
          createdAt: hook.createdAt.toISOString(),
          updatedAt: hook.updatedAt.toISOString(),
        }))}
        projectId={project.id}
      />
    </>
  );
}
