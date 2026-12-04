import {
  AppError,
  can,
  getIssueDetail,
  getProjectByKey,
  listDeletedIssues,
  listProjectLabels,
  listProjectMembers,
  listProjectSprints,
  listProjects,
  parseIssueKey,
  resolveProjectContext,
} from "@app/core";
import { notFound, redirect } from "next/navigation";
import { ProjectShell } from "@/components/project-shell";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { IssueFullPage } from "./issue-full-page";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ issueKey: string }>;
  searchParams: Promise<{ from?: string | string[]; returnTo?: string | string[] }>;
};

function firstValue(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

function safeReturnTo(value: string | string[] | undefined): string | null {
  const path = firstValue(value);

  if (!path?.startsWith("/") || path.startsWith("//")) {
    return null;
  }

  return path;
}

export default async function BrowseIssuePage({ params, searchParams }: PageProps) {
  const { issueKey } = await params;
  const { returnTo } = await searchParams;
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const projects = await listProjects(db, {
    userId: auth.user.id,
    isInstanceAdmin: auth.user.isAdmin,
  });
  const shellProjects = projects.map((project) => ({
    id: project.id,
    key: project.key,
    name: project.name,
    description: project.description,
  }));
  const resolvedReturnTo = safeReturnTo(returnTo);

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
    const shellProject = shellProjects.find((project) => project.id === detail.project.id) ?? {
      ...detail.project,
      description: null,
    };

    return (
      <ProjectShell
        canRestore={can(context.access, "restore")}
        project={shellProject}
        projects={shellProjects}
      >
        <IssueFullPage
          canEdit={can(context.access, "edit_content")}
          detail={{
            ...detail,
            resolvedAt: detail.resolvedAt?.toISOString() ?? null,
            createdAt: detail.createdAt.toISOString(),
            updatedAt: detail.updatedAt.toISOString(),
            fieldValues: detail.fieldValues.map((entry) => ({
              ...entry,
              field: {
                ...entry.field,
                archivedAt: entry.field.archivedAt?.toISOString() ?? null,
                createdAt: entry.field.createdAt.toISOString(),
              },
            })),
          }}
          issueKey={issueKey}
          labels={labels}
          members={members}
          project={{ key: detail.project.key, name: detail.project.name }}
          returnTo={resolvedReturnTo}
          sprints={sprints.map((sprint) => ({
            ...sprint,
            startedAt: sprint.startedAt?.toISOString() ?? null,
            closedAt: sprint.closedAt?.toISOString() ?? null,
          }))}
        />
      </ProjectShell>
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
              const shellProject = shellProjects.find((item) => item.id === project.id) ?? {
                id: project.id,
                key: project.key,
                name: project.name,
                description: project.description,
              };

              return (
                <ProjectShell canRestore project={shellProject} projects={shellProjects}>
                  <IssueFullPage
                    canEdit={false}
                    deleted={{
                      id: deleted.id,
                      number: deleted.number,
                      title: deleted.title,
                      type: deleted.type,
                      statusName: deleted.statusName,
                      statusCategory: deleted.statusCategory,
                      deletedAt: deleted.deletedAt?.toISOString() ?? null,
                    }}
                    issueKey={issueKey}
                    labels={[]}
                    members={[]}
                    project={{ key: project.key, name: project.name }}
                    returnTo={resolvedReturnTo}
                    sprints={[]}
                  />
                </ProjectShell>
              );
            }
          }
        }
      }
    }

    notFound();
  }
}
