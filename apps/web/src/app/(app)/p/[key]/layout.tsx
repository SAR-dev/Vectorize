import { can, getProjectByKey, listProjects, resolveProjectContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { ProjectShell } from "@/components/project-shell";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ key: string }>;
};

export default async function ProjectLayout({ children, params }: LayoutProps) {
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

  if (!context || !can(context.access, "view")) {
    notFound();
  }

  const projects = await listProjects(db, {
    userId: auth.user.id,
    isInstanceAdmin: auth.user.isAdmin,
  });

  return (
    <ProjectShell
      canRestore={can(context.access, "restore")}
      project={{
        id: project.id,
        key: project.key,
        name: project.name,
        description: project.description,
      }}
      projects={projects.map((item) => ({
        id: item.id,
        key: item.key,
        name: item.name,
        description: item.description,
      }))}
    >
      {children}
    </ProjectShell>
  );
}
