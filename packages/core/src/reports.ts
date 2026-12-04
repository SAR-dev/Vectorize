import { type Database, issueEvents, issues, sprintDailyStats, sprints } from "@app/db";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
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

export type CreatedResolvedPoint = {
  day: string;
  created: number;
  resolved: number;
};

export async function getProjectReports(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<{
  summaries: SprintReportSummary[];
  burndown: SprintBurndownPoint[];
  createdResolved: CreatedResolvedPoint[];
}> {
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

  const createdResolved = await getCreatedResolvedReport(db, input);

  if (sprintRows.length === 0) {
    return { summaries: [], burndown: [], createdResolved };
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

  return { summaries, burndown, createdResolved };
}

export async function getCreatedResolvedReport(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<CreatedResolvedPoint[]> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "view");

  const createdRows = await db.execute(sql`
    select to_char(date_trunc('day', ${issueEvents.createdAt}), 'YYYY-MM-DD') as day,
           count(*)::int as count
    from ${issueEvents}
    join ${issues} on ${issues.id} = ${issueEvents.issueId}
    where ${issues.projectId} = ${input.projectId}::uuid
      and ${issueEvents.type} = 'issue_created'
      and ${issueEvents.createdAt} >= now() - interval '30 days'
    group by 1
  `);
  const resolvedRows = await db.execute(sql`
    select to_char(date_trunc('day', ${issues.resolvedAt}), 'YYYY-MM-DD') as day,
           count(*)::int as count
    from ${issues}
    where ${issues.projectId} = ${input.projectId}::uuid
      and ${issues.resolvedAt} is not null
      and ${issues.resolvedAt} >= now() - interval '30 days'
    group by 1
  `);

  const byDay = new Map<string, CreatedResolvedPoint>();
  for (let offset = 29; offset >= 0; offset -= 1) {
    const day = new Date(Date.now() - offset * 86_400_000).toISOString().slice(0, 10);
    byDay.set(day, { day, created: 0, resolved: 0 });
  }
  for (const row of createdRows as unknown as Array<{ day: string; count: number }>) {
    const point = byDay.get(row.day);
    if (point) point.created = Number(row.count);
  }
  for (const row of resolvedRows as unknown as Array<{ day: string; count: number }>) {
    const point = byDay.get(row.day);
    if (point) point.resolved = Number(row.count);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}
