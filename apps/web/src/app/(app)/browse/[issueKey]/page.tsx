import {
  AppError,
  can,
  getIssueDetail,
  getProjectByKey,
  listDeletedIssues,
  listProjectLabels,
  listProjectMembers,
  listProjectSprints,
  parseIssueKey,
  resolveProjectContext,
} from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { IssueFullPage } from "./issue-full-page";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ issueKey: string }>;
};

export default async function BrowseIssuePage({ params }: PageProps) {
  const { issueKey } = await params;
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();

  try {
    const detail = await getIssueDetail(db, {
      issueKey,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    const context = await resolveProjectContext(db, {
      projectId: detail.project.id,
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    if (!context || !can(context.access, "view")) {
      notFound();
    }

    const [members, labels, sprints] = await Promise.all([
      listProjectMembers(db, detail.project.id),
      listProjectLabels(db, detail.project.id),
      listProjectSprints(db, detail.project.id),
    ]);

    return (
      <IssueFullPage
        canEdit={can(context.access, "edit_content")}
        project={{ key: detail.project.key, name: detail.project.name }}
        detail={{
          ...detail,
          resolvedAt: detail.resolvedAt?.toISOString() ?? null,
          createdAt: detail.createdAt.toISOString(),
          updatedAt: detail.updatedAt.toISOString(),
        }}
        labels={labels}
        members={members}
        sprints={sprints.map((sprint) => ({
          ...sprint,
          startedAt: sprint.startedAt?.toISOString() ?? null,
          closedAt: sprint.closedAt?.toISOString() ?? null,
        }))}
      />
    );
  } catch (error) {
    // A deleted issue in a project the actor can restore renders a restore banner;
    // anything else must not reveal whether the issue exists.
    if (error instanceof AppError && error.code === "NOT_FOUND") {
      const parsed = parseIssueKey(issueKey);

      if (parsed) {
        const project = await getProjectByKey(db, parsed.projectKey);

        if (project) {
          const context = await resolveProjectContext(db, {
            projectId: project.id,
            userId: auth.user.id,
            instanceAdmin: auth.user.isAdmin,
          });

          if (context && can(context.access, "restore")) {
            const rows = await listDeletedIssues(db, {
              projectId: project.id,
              actorId: auth.user.id,
              instanceAdmin: auth.user.isAdmin,
            });
            const deleted = rows.find((row) => row.number === parsed.number);

            if (deleted) {
              return (
                <IssueFullPage
                  canEdit={false}
                  project={{ key: project.key, name: project.name }}
                  deleted={{
                    id: deleted.id,
                    number: deleted.number,
                    title: deleted.title,
                    type: deleted.type,
                    statusName: deleted.statusName,
                    statusCategory: deleted.statusCategory,
                    deletedAt: deleted.deletedAt?.toISOString() ?? null,
                  }}
                  labels={[]}
                  members={[]}
                  sprints={[]}
                />
              );
            }
          }
        }
      }
    }

    notFound();
  }
}
