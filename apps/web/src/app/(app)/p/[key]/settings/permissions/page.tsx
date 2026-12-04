import { can, getPermissionScheme, getProjectByKey, resolveProjectContext } from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { PermissionSettings } from "./permission-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function PermissionSettingsPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "manage_permissions")) {
    notFound();
  }

  const [scheme, t] = await Promise.all([
    getPermissionScheme(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
    getTranslations("permissions"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <PermissionSettings initialScheme={scheme} projectId={project.id} />
    </>
  );
}
