import {
  can,
  getProjectByKey,
  listAutomationRules,
  listProjectIssueTypes,
  listProjectMembers,
  listProjectStatuses,
  resolveProjectContext,
} from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { AutomationSettings } from "./automation-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function AutomationSettingsPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "manage_automation")) {
    notFound();
  }

  const actor = {
    projectId: project.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  };
  const [rules, issueTypes, statuses, members, t] = await Promise.all([
    listAutomationRules(db, actor),
    listProjectIssueTypes(db, project.id),
    listProjectStatuses(db, project.id),
    listProjectMembers(db, project.id),
    getTranslations("automation"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <AutomationSettings
        initialRules={rules.map((rule) => ({
          ...rule,
          createdAt: rule.createdAt.toISOString(),
          updatedAt: rule.updatedAt.toISOString(),
        }))}
        issueTypes={issueTypes.map((type) => ({ id: type.id, name: type.name }))}
        members={members.map((member) => ({
          id: member.id,
          name: member.name ?? member.email,
        }))}
        projectId={project.id}
        statuses={statuses.map((status) => ({
          id: status.id,
          name: status.name,
          category: status.category,
        }))}
      />
    </>
  );
}
