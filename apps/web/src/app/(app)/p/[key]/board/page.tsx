import {
  can,
  getProjectByKey,
  listBoardViews,
  listIssues,
  listProjectLabels,
  listProjectMembers,
  listProjectSprints,
  listProjectStatuses,
  resolveProjectContext,
} from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { BoardPage } from "./board-page";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
  searchParams: Promise<{ issue?: string }>;
};

export default async function ProjectBoardPage({ params, searchParams }: PageProps) {
  const { key } = await params;
  const { issue: initialIssueId } = await searchParams;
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

  const [statuses, members, labels, sprints, issues, views] = await Promise.all([
    listProjectStatuses(db, project.id),
    listProjectMembers(db, project.id),
    listProjectLabels(db, project.id),
    listProjectSprints(db, project.id),
    listIssues(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
      limit: 100,
      order: "rank",
    }),
    listBoardViews(db, {
      projectId: project.id,
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    }),
  ]);

  return (
    <BoardPage
      canComment={can(context.access, "comment")}
      canEdit={can(context.access, "edit_content")}
      canManageBoard={can(context.access, "manage_board")}
      currentUserId={auth.user.id}
      initialIssueId={initialIssueId ?? null}
      initialCursor={issues.nextCursor?.kind === "rank" ? issues.nextCursor : null}
      initialIssues={issues.items.map((issue) => ({
        ...issue,
        updatedAt: issue.updatedAt.toISOString(),
      }))}
      boardViews={views.map((view) => ({
        ...view,
        swimlane: view.swimlane as "none" | "assignee" | "priority" | "epic",
        shared: view.shared,
        createdAt: view.createdAt.toISOString(),
      }))}
      labels={labels}
      members={members}
      project={{
        id: project.id,
        key: project.key,
        name: project.name,
        description: project.description,
        boardSwimlane: project.boardSwimlane as "none" | "assignee" | "priority" | "epic",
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
