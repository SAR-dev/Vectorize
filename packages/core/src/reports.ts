import { type Database, sprintDailyStats, sprints } from "@app/db";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { resolveProjectContext } from "./projects";

export type SprintReportSummary = {
  id: string;
  name: string;
  state: string;
  startDate: string | null;
  endDate: string | null;
  scope: number;
  remaining: number;
  completed: number;
  issueCount: number;
  completedCount: number;
  remainingCount: number;
};

export type SprintBurndownPoint = {
  day: string;
  scope: number;
  remaining: number;
  issueCount: number;
  remainingCount: number;
};

export async function getProjectReports(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<{ summaries: SprintReportSummary[]; burndown: SprintBurndownPoint[] }> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "view");

  const sprintRows = await db
    .select()
    .from(sprints)
    .where(eq(sprints.projectId, input.projectId))
    .orderBy(desc(sprints.startDate));

  if (sprintRows.length === 0) {
    return { summaries: [], burndown: [] };
  }

  const stats = await db
    .select()
    .from(sprintDailyStats)
    .where(
      inArray(
        sprintDailyStats.sprintId,
        sprintRows.map((sprint) => sprint.id),
      ),
    )
    .orderBy(asc(sprintDailyStats.day));

  const bySprint = new Map<string, typeof stats>();
  for (const row of stats) {
    bySprint.set(row.sprintId, [...(bySprint.get(row.sprintId) ?? []), row]);
  }

  const summaries = sprintRows.map((sprint) => {
    const rows = bySprint.get(sprint.id) ?? [];
    const latest = rows.at(-1);
    const scope = latest ? Number(latest.scope) : 0;
    const remaining = latest ? Number(latest.remaining) : 0;
    const issueCount = latest?.issueCount ?? 0;
    const remainingCount = latest?.remainingCount ?? 0;
    return {
      id: sprint.id,
      name: sprint.name,
      state: sprint.state,
      startDate: sprint.startDate,
      endDate: sprint.endDate,
      scope,
      remaining,
      completed: Math.max(0, scope - remaining),
      issueCount,
      completedCount: Math.max(0, issueCount - remainingCount),
      remainingCount,
    };
  });

  const focus =
    sprintRows.find((sprint) => sprint.state === "active") ??
    sprintRows.find((sprint) => sprint.state === "closed") ??
    sprintRows[0];

  const burndown = focus
    ? (bySprint.get(focus.id) ?? []).map((row) => ({
        day: row.day,
        scope: Number(row.scope),
        remaining: Number(row.remaining),
        issueCount: row.issueCount,
        remainingCount: row.remainingCount,
      }))
    : [];

  return { summaries, burndown };
}
