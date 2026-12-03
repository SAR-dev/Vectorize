import { can, getProjectByKey, listDeletedIssues, resolveProjectContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { TrashPage } from "./trash-page";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

export default async function ProjectTrashPage({ params }: PageProps) {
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

  if (!context || !can(context.access, "restore")) {
    notFound();
  }

  const rows = await listDeletedIssues(db, {
    projectId: project.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });

  return (
    <TrashPage
      initialIssues={rows.map((row) => ({
        ...row,
        deletedAt: row.deletedAt?.toISOString() ?? null,
      }))}
      project={{ id: project.id, key: project.key, name: project.name }}
    />
  );
}
