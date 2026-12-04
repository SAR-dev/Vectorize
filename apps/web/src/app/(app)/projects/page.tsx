import { listProjects, resolveSession, SESSION_COOKIE_NAME } from "@app/core";
import { EmptyState, PageHeader } from "@app/ui";
import { FolderKanban } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getAuthSettings, getEnv } from "@/server/env";
import { NewProjectDialog } from "./new-project-dialog";
import { type ProjectRowData, ProjectsTable } from "./projects-table";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const t = await getTranslations("projects");
  const authT = await getTranslations("auth");
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const auth = token ? await resolveSession(getDb(), token, getAuthSettings(getEnv())) : null;

  const rows = auth
    ? await listProjects(getDb(), {
        userId: auth.user.id,
        isInstanceAdmin: auth.user.isAdmin,
      })
    : [];

  const tableRows: ProjectRowData[] = rows.map((project) => ({
    key: project.key,
    name: project.name,
    access:
      project.defaultRole === "viewer"
        ? "view"
        : project.defaultRole === "editor"
          ? "edit"
          : "private",
    member: project.membershipRole !== null,
    openIssueCount: project.openIssueCount,
    lastActivityAt: project.lastActivityAt.toISOString(),
  }));

  return (
    <>
      <PageHeader
        actions={auth ? <NewProjectDialog /> : undefined}
        description={auth ? t("subtitleCount", { count: rows.length }) : t("subtitle")}
        title={t("title")}
      />

      {auth && rows.length > 0 ? <ProjectsTable rows={tableRows} /> : null}

      {!auth ? (
        <EmptyState
          action={
            <Link className="btn btn--primary" href="/login">
              {authT("signIn")}
            </Link>
          }
          description={t("subtitle")}
          icon={<FolderKanban aria-hidden="true" className="nav-icon" />}
          title={t("signInToCreate")}
        />
      ) : null}

      {auth && rows.length === 0 ? (
        <EmptyState
          action={<NewProjectDialog label={t("emptyAction")} />}
          description={t("emptyCopy")}
          icon={<FolderKanban aria-hidden="true" className="nav-icon" />}
          title={t("emptyTitle")}
        />
      ) : null}
    </>
  );
}
