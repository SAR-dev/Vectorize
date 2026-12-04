import { getDashboardData, listProjects } from "@app/core";
import { PageHeader } from "@app/ui";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { DashboardWidgets } from "./dashboard-widgets";

export const dynamic = "force-dynamic";

export default async function DashboardsPage() {
  const auth = await getSessionAuth();
  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const [projects, widgets, t, locale] = await Promise.all([
    listProjects(db, { userId: auth.user.id, isInstanceAdmin: auth.user.isAdmin }),
    getDashboardData(db, {
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
    getTranslations("dashboard"),
    getLocale(),
  ]);

  return (
    <>
      <PageHeader description={t("subtitle")} title={t("title")} />
      <DashboardWidgets
        locale={locale}
        projects={projects.map((project) => ({
          id: project.id,
          key: project.key,
          name: project.name,
          openIssueCount: project.openIssueCount,
          lastActivityAt: project.lastActivityAt.toISOString(),
        }))}
        widgets={widgets.map((widget) => ({
          ...widget,
          issues: widget.issues?.map((issue) => ({
            ...issue,
            updatedAt: issue.updatedAt.toISOString(),
          })),
        }))}
      />
    </>
  );
}
