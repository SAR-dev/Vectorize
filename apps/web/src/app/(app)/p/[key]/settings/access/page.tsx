import {
  can,
  getProjectByKey,
  listAssignableGroups,
  listProjectGroupGrants,
  listProjectMembers,
  resolveProjectContext,
} from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { AccessReview } from "./access-review";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function AccessSettingsPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "manage_members")) {
    notFound();
  }

  const actor = {
    projectId: project.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  };
  const [members, grants, groups, t] = await Promise.all([
    listProjectMembers(db, project.id),
    listProjectGroupGrants(db, actor),
    listAssignableGroups(db),
    getTranslations("accessReview"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <AccessReview
        defaultRole={project.defaultRole}
        grants={grants}
        groups={groups}
        members={members.map((member) => ({
          id: member.id,
          name: member.name ?? member.email,
          email: member.email,
          role: member.role,
        }))}
        projectId={project.id}
      />
    </>
  );
}
