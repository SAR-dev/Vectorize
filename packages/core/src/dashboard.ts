import { type Database, dashboardWidgets, type IssuePriority } from "@app/db";
import { and, asc, eq } from "drizzle-orm";
import { AppError } from "./errors";
import { newId } from "./ids";
import { listIssues, listProjectSprints } from "./issues";
import { listProjects, resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

export const DASHBOARD_WIDGET_TYPES = ["assigned", "recent", "project_open", "sprint"] as const;

export type DashboardWidgetType = (typeof DASHBOARD_WIDGET_TYPES)[number];

const typeSet = new Set<string>(DASHBOARD_WIDGET_TYPES);

export type DashboardWidgetInput = {
  type: DashboardWidgetType;
  title: string;
  projectId?: string | null;
};

export type DashboardIssue = {
  id: string;
  key: string;
  title: string;
  projectKey: string;
  status: string;
  statusCategory: string;
  priority: IssuePriority;
  updatedAt: Date;
};

export type DashboardWidgetData = {
  id: string;
  type: DashboardWidgetType;
  title: string;
  projectId: string | null;
  issues?: DashboardIssue[];
  project?: { key: string; name: string; openIssues: number };
  sprint?: { name: string; state: string; total: number; done: number } | null;
};

async function validateWidget(
  db: Pick<Database, "select">,
  input: { userId: string; instanceAdmin: boolean } & DashboardWidgetInput,
) {
  if (!typeSet.has(input.type)) {
    throw new AppError("BAD_REQUEST", "Unsupported dashboard widget", {
      reason: "WIDGET_TYPE",
    });
  }
  const title = input.title.trim();
  if (!title) {
    throw new AppError("BAD_REQUEST", "Widget title is required", {
      reason: "TITLE_REQUIRED",
    });
  }
  if (title.length > 80) {
    throw new AppError("BAD_REQUEST", "Widget title is too long");
  }
  if (input.type === "project_open" || input.type === "sprint") {
    if (!input.projectId) {
      throw new AppError("BAD_REQUEST", "Choose a project for this widget");
    }
    const context = await resolveProjectContext(db, {
      projectId: input.projectId,
      userId: input.userId,
      instanceAdmin: input.instanceAdmin,
    });
    if (!context) {
      throw new AppError("NOT_FOUND", "Project not found");
    }
  }
}

export async function listDashboardWidgets(db: Pick<Database, "select">, userId: string) {
  return db
    .select()
    .from(dashboardWidgets)
    .where(eq(dashboardWidgets.userId, userId))
    .orderBy(asc(dashboardWidgets.position), asc(dashboardWidgets.createdAt));
}

export async function createDashboardWidget(
  tx: Transaction,
  input: { userId: string; instanceAdmin: boolean } & DashboardWidgetInput,
) {
  await validateWidget(tx, input);
  const existing = await listDashboardWidgets(tx, input.userId);
  if (existing.length >= 20) {
    throw new AppError("BAD_REQUEST", "You can have at most 20 dashboard widgets");
  }
  const [widget] = await tx
    .insert(dashboardWidgets)
    .values({
      id: newId(),
      userId: input.userId,
      type: input.type,
      title: input.title.trim(),
      projectId:
        input.type === "project_open" || input.type === "sprint" ? (input.projectId ?? null) : null,
      position: existing.length,
    })
    .returning();
  if (!widget) {
    throw new AppError("INTERNAL", "Could not create the dashboard widget");
  }
  return widget;
}

export async function deleteDashboardWidget(
  tx: Transaction,
  input: { userId: string; widgetId: string },
) {
  const [removed] = await tx
    .delete(dashboardWidgets)
    .where(and(eq(dashboardWidgets.id, input.widgetId), eq(dashboardWidgets.userId, input.userId)))
    .returning({ id: dashboardWidgets.id });
  if (!removed) {
    throw new AppError("NOT_FOUND", "Dashboard widget not found");
  }
  return { ok: true as const };
}

function mapIssue(
  issue: Awaited<ReturnType<typeof listIssues>>["items"][number],
  projectKey: string,
): DashboardIssue {
  return {
    id: issue.id,
    key: issue.key,
    title: issue.title,
    projectKey,
    status: issue.status.name,
    statusCategory: issue.status.category,
    priority: issue.priority,
    updatedAt: issue.updatedAt,
  };
}

export async function getDashboardData(
  db: Database,
  input: { userId: string; instanceAdmin: boolean },
): Promise<DashboardWidgetData[]> {
  const [widgets, projects] = await Promise.all([
    listDashboardWidgets(db, input.userId),
    listProjects(db, {
      userId: input.userId,
      isInstanceAdmin: input.instanceAdmin,
      includeStats: true,
    }),
  ]);
  const projectSummary = new Map(projects.map((project) => [project.id, project]));
  const result: DashboardWidgetData[] = [];

  for (const widget of widgets) {
    const type = widget.type as DashboardWidgetType;
    if (type === "assigned") {
      const issues: DashboardIssue[] = [];
      for (const project of projects.slice(0, 25)) {
        const page = await listIssues(db, {
          projectId: project.id,
          actorId: input.userId,
          instanceAdmin: input.instanceAdmin,
          query: "assignee:me is:open",
          limit: 5,
        });
        for (const issue of page.items) {
          issues.push(mapIssue(issue, project.key));
        }
      }
      result.push({
        id: widget.id,
        type,
        title: widget.title,
        projectId: null,
        issues: issues.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 10),
      });
      continue;
    }

    if (type === "recent") {
      const issues: DashboardIssue[] = [];
      for (const project of projects.slice(0, 25)) {
        const page = await listIssues(db, {
          projectId: project.id,
          actorId: input.userId,
          instanceAdmin: input.instanceAdmin,
          limit: 3,
        });
        for (const issue of page.items) {
          issues.push(mapIssue(issue, project.key));
        }
      }
      result.push({
        id: widget.id,
        type,
        title: widget.title,
        projectId: null,
        issues: issues.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 10),
      });
      continue;
    }

    const project = widget.projectId ? projectSummary.get(widget.projectId) : null;
    if (!project) {
      result.push({
        id: widget.id,
        type,
        title: widget.title,
        projectId: widget.projectId,
        project: undefined,
      });
      continue;
    }

    if (type === "project_open") {
      result.push({
        id: widget.id,
        type,
        title: widget.title,
        projectId: project.id,
        project: {
          key: project.key,
          name: project.name,
          openIssues: project.openIssueCount,
        },
      });
      continue;
    }

    const sprints = await listProjectSprints(db, project.id);
    const active = sprints.find((sprint) => sprint.state === "active") ?? sprints[0] ?? null;
    if (!active) {
      result.push({
        id: widget.id,
        type: "sprint",
        title: widget.title,
        projectId: project.id,
        sprint: null,
      });
      continue;
    }
    const page = await listIssues(db, {
      projectId: project.id,
      actorId: input.userId,
      instanceAdmin: input.instanceAdmin,
      query: `sprint:"${active.name.replaceAll('"', "")}"`,
      limit: 100,
    });
    result.push({
      id: widget.id,
      type: "sprint",
      title: widget.title,
      projectId: project.id,
      sprint: {
        name: active.name,
        state: active.state,
        total: page.items.length,
        done: page.items.filter((issue) => issue.status.category === "done").length,
      },
    });
  }

  return result;
}
