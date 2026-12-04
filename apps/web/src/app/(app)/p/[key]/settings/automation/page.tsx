import {
  can,
  getProjectByKey,
  listAutomationConditionOptions,
  listAutomationRules,
  listAutomationRuns,
  listIssues,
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
  const [rules, runs, options, issueTypes, statuses, members, issuePage, t] = await Promise.all([
    listAutomationRules(db, actor),
    listAutomationRuns(db, actor),
    listAutomationConditionOptions(db, actor),
    listProjectIssueTypes(db, project.id),
    listProjectStatuses(db, project.id),
    listProjectMembers(db, project.id),
    listIssues(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
      limit: 100,
    }),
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
        initialRuns={runs.map((run) => ({
          ...run,
          createdAt: run.createdAt.toISOString(),
          issue: issuePage.items.find((issue) => issue.id === run.issueId)
            ? {
                key:
                  issuePage.items.find((issue) => issue.id === run.issueId)?.key ??
                  run.issueId ??
                  "",
              }
            : null,
        }))}
        initialRules={rules.map((rule) => ({
          ...rule,
          createdAt: rule.createdAt.toISOString(),
          updatedAt: rule.updatedAt.toISOString(),
        }))}
        issueTypes={issueTypes.map((type) => ({ id: type.id, name: type.name }))}
        issues={issuePage.items.map((issue) => ({
          id: issue.id,
          key: issue.key,
          title: issue.title,
        }))}
        members={members.map((member) => ({
          id: member.id,
          name: member.name ?? member.email,
        }))}
        options={{
          labels: options.labels,
          components: options.components,
          sprints: options.sprints,
          fields: options.fields,
        }}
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
