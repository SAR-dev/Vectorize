import { listProjects } from "@app/core";
import { buttonVariants, EmptyState, PageHeader } from "@app/ui";
import { FolderKanban } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { NewProjectDialog } from "./new-project-dialog";
import { type ProjectRowData, ProjectsTable } from "./projects-table";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const t = await getTranslations("projects");
  const authT = await getTranslations("auth");
  const auth = await getSessionAuth();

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
            <Link className={buttonVariants({ variant: "primary" })} href="/login">
              {authT("signIn")}
            </Link>
          }
          description={t("subtitle")}
          icon={<FolderKanban aria-hidden="true" className="size-4 shrink-0" />}
          title={t("signInToCreate")}
        />
      ) : null}

      {auth && rows.length === 0 ? (
        <EmptyState
          action={<NewProjectDialog label={t("emptyAction")} />}
          description={t("emptyCopy")}
          icon={<FolderKanban aria-hidden="true" className="size-4 shrink-0" />}
          title={t("emptyTitle")}
        />
      ) : null}
    </>
  );
}
