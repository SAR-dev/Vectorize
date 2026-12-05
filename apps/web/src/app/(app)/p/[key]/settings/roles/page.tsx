import {
  CUSTOM_ROLE_PERMISSIONS,
  can,
  getProjectByKey,
  listProjectRoles,
  resolveProjectContext,
} from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { RoleSettings } from "./role-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function RoleSettingsPage({ params }: PageProps) {
  const { key } = await params;
  const auth = await getSessionAuth();
  if (!auth) redirect("/landing");

  const db = getDb();
  const project = await getProjectByKey(db, key);
  if (!project) notFound();

  const context = await resolveProjectContext(db, {
    projectId: project.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  if (!context || !can(context.access, "manage_access")) notFound();

  const [roles, t] = await Promise.all([
    listProjectRoles(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
    getTranslations("roles"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <RoleSettings
        initialRoles={roles}
        permissions={[...CUSTOM_ROLE_PERMISSIONS]}
        projectId={project.id}
      />
    </>
  );
}
