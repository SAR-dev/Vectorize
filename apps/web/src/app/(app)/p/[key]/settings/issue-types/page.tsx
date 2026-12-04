import { can, getProjectByKey, listProjectIssueTypes, resolveProjectContext } from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { IssueTypeSettings } from "./issue-type-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function IssueTypeSettingsPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "manage_issue_types")) {
    notFound();
  }

  const [types, t] = await Promise.all([
    listProjectIssueTypes(db, project.id, { includeArchived: true }),
    getTranslations("issueTypes"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <IssueTypeSettings
        initialTypes={types.map((type) => ({
          ...type,
          archivedAt: type.archivedAt?.toISOString() ?? null,
          createdAt: type.createdAt.toISOString(),
        }))}
        project={{ id: project.id, key: project.key, name: project.name }}
      />
    </>
  );
}
