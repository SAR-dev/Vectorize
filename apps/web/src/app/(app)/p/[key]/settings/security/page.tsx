import {
  can,
  getProjectByKey,
  listAssignableGroups,
  listProjectMembers,
  listSecurityLevels,
  resolveProjectContext,
} from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { SecurityLevelSettings } from "./security-level-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function SecuritySettingsPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "manage_issue_security")) {
    notFound();
  }

  const actor = {
    projectId: project.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  };
  const [levels, members, groups, t] = await Promise.all([
    listSecurityLevels(db, actor),
    listProjectMembers(db, project.id),
    listAssignableGroups(db),
    getTranslations("securityLevels"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <SecurityLevelSettings
        defaultLevelId={project.defaultSecurityLevelId}
        groups={groups}
        initialLevels={levels.map((level) => ({
          ...level,
          createdAt: level.createdAt.toISOString(),
        }))}
        members={members.map((member) => ({
          id: member.id,
          name: member.name ?? member.email,
        }))}
        projectId={project.id}
      />
    </>
  );
}
