import { can, getProjectByKey, listProjectMembers, resolveProjectContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { ProjectMembers } from "./project-members";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

export default async function ProjectMembersPage({ params }: PageProps) {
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

  const members = await listProjectMembers(db, project.id);

  return (
    <ProjectMembers
      currentUserId={auth.user.id}
      members={members}
      project={{ id: project.id, key: project.key, name: project.name }}
    />
  );
}
