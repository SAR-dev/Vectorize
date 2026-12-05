import { can, getProjectByKey, getReleaseHub, resolveProjectContext } from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { ReleaseHub } from "./release-hub";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ key: string }> };

export default async function ReleasesPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "view")) notFound();
  const [rows, t] = await Promise.all([
    getReleaseHub(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
    getTranslations("releases"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <ReleaseHub
        canManage={can(context.access, "manage_fields")}
        releases={rows.map((row) => ({
          ...row,
          releasedAt: row.releasedAt?.toISOString() ?? null,
        }))}
      />
    </>
  );
}
