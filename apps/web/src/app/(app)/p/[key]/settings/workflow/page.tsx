import { can, getProjectByKey, listWorkflow, resolveProjectContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { WorkflowEditor } from "./workflow-editor";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

export default async function WorkflowSettingsPage({ params }: PageProps) {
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

  if (!context || !can(context.access, "manage_workflow")) {
    notFound();
  }

  const workflow = await listWorkflow(db, project.id);

  return (
    <WorkflowEditor
      project={{ id: project.id, key: project.key, name: project.name }}
      statuses={workflow.statuses}
      transitions={workflow.transitions}
    />
  );
}
