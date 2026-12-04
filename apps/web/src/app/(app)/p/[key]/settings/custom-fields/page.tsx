import { can, getProjectByKey, listProjectFields, resolveProjectContext } from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { CustomFieldSettings } from "./custom-field-settings";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ key: string }> };

export default async function CustomFieldSettingsPage({ params }: PageProps) {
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
  if (!context || !can(context.access, "manage_fields")) {
    notFound();
  }

  const [fields, t] = await Promise.all([
    listProjectFields(db, project.id, { includeArchived: true }),
    getTranslations("customFields"),
  ]);

  return (
    <>
      <PageHeader
        description={t("subtitle", { project: project.name })}
        eyebrow={project.key}
        title={t("title")}
      />
      <CustomFieldSettings
        initialFields={fields.map((field) => ({
          ...field,
          archivedAt: field.archivedAt?.toISOString() ?? null,
          createdAt: field.createdAt.toISOString(),
        }))}
        project={{ id: project.id, key: project.key, name: project.name }}
      />
    </>
  );
}
