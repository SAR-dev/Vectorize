import {
  can,
  getProjectByKey,
  listProjectComponents,
  listProjectVersions,
  resolveProjectContext,
} from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { FieldSettings } from "./field-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function FieldSettingsPage({ params }: PageProps) {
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

  const [components, versions] = await Promise.all([
    listProjectComponents(db, project.id),
    listProjectVersions(db, project.id),
  ]);

  return (
    <FieldSettings
      components={components}
      project={{ id: project.id, key: project.key, name: project.name }}
      versions={versions.map((version) => ({
        ...version,
        releasedAt: version.releasedAt?.toISOString() ?? null,
      }))}
    />
  );
}
