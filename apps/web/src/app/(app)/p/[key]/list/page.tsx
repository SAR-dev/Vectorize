import {
  can,
  getProjectByKey,
  listIssues,
  listProjectFields,
  listProjectLabels,
  listProjectMembers,
  listProjectSprints,
  listProjectStatuses,
  resolveProjectContext,
} from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { IssueListPage } from "./issue-list-page";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ issue?: string; create?: string; query?: string }>;
};

export default async function ProjectListPage({ params, searchParams }: PageProps) {
  const { key } = await params;
  const { issue: initialIssueId, create, query } = await searchParams;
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

  const [statuses, members, labels, sprints, customFields, issuePage] = await Promise.all([
    listProjectStatuses(db, project.id),
    listProjectMembers(db, project.id),
    listProjectLabels(db, project.id),
    listProjectSprints(db, project.id),
    listProjectFields(db, project.id),
    listIssues(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
      query: query || undefined,
      limit: 50,
    }),
  ]);

  return (
    <IssueListPage
      initialCursor={
        issuePage.nextCursor?.kind === "updated"
          ? {
              kind: "updated" as const,
              updatedAt: issuePage.nextCursor.updatedAt.toISOString(),
              id: issuePage.nextCursor.id,
            }
          : issuePage.nextCursor
      }
      initialCreateOpen={create === "1"}
      initialIssueId={initialIssueId ?? null}
      initialQuery={query ?? ""}
      initialIssues={issuePage.items.map((issue) => ({
        ...issue,
        updatedAt: issue.updatedAt.toISOString(),
      }))}
      currentUserId={auth.user.id}
      canComment={can(context.access, "comment")}
      canEdit={can(context.access, "edit_content")}
      customFields={customFields.map((field) => ({
        ...field,
        archivedAt: field.archivedAt?.toISOString() ?? null,
        createdAt: field.createdAt.toISOString(),
      }))}
      labels={labels}
      members={members}
      project={{
        id: project.id,
        key: project.key,
        name: project.name,
        description: project.description,
        boardSwimlane: project.boardSwimlane as "none" | "assignee" | "priority",
      }}
      sprints={sprints.map((sprint) => ({
        ...sprint,
        startedAt: sprint.startedAt?.toISOString() ?? null,
        closedAt: sprint.closedAt?.toISOString() ?? null,
      }))}
      statuses={statuses}
    />
  );
}
