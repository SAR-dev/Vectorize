import { listGroups, listProjects, listSpaces } from "@app/core";
import { PageHeader } from "@app/ui";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { GroupSettings } from "./group-settings";

export const dynamic = "force-dynamic";

export default async function AdminGroupsPage() {
  const auth = await getSessionAuth();
  if (!auth) {
    redirect("/landing");
  }
  if (!auth.user.isAdmin) {
    notFound();
  }

  const db = getDb();
  const [groups, projects, spaces, t] = await Promise.all([
    listGroups(db),
    listProjects(db, { userId: auth.user.id, isInstanceAdmin: true }),
    listSpaces(db, { userId: auth.user.id, instanceAdmin: true }),
    getTranslations("groups"),
  ]);

  return (
    <>
      <PageHeader description={t("subtitle")} eyebrow="Admin" title={t("title")} />
      <GroupSettings
        initialGroups={groups}
        projects={projects.map((project) => ({
          id: project.id,
          key: project.key,
          name: project.name,
        }))}
        spaces={spaces.map((space) => ({ id: space.id, key: space.key, name: space.name }))}
      />
    </>
  );
}
