import { type Database, sql } from "@app/db";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { resolveProjectContext } from "./projects";

export type TimeReport = {
  totalSeconds: number;
  users: Array<{ userId: string; name: string; seconds: number; entries: number }>;
  issues: Array<{ issueId: string; key: string; title: string; seconds: number; entries: number }>;
};

export async function getTimeReport(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<TimeReport> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) throw new AppError("NOT_FOUND", "Project not found");
  assertCan(context.access, "view");

  const users = (await db.execute(sql`
    select u.id as "userId", u.name, sum(w.time_spent_seconds)::int as seconds,
           count(*)::int as entries
    from worklogs w
    join issues i on i.id = w.issue_id
    join users u on u.id = w.author_id
    where i.project_id = ${input.projectId}::uuid and i.deleted_at is null
    group by u.id, u.name
    order by seconds desc
  `)) as unknown as TimeReport["users"];

  const issues = (await db.execute(sql`
    select i.id as "issueId", i.number, i.title, sum(w.time_spent_seconds)::int as seconds,
           count(*)::int as entries
    from worklogs w
    join issues i on i.id = w.issue_id
    where i.project_id = ${input.projectId}::uuid and i.deleted_at is null
    group by i.id, i.number, i.title
    order by seconds desc
    limit 50
  `)) as unknown as Array<{
    issueId: string;
    number: number;
    title: string;
    seconds: number;
    entries: number;
  }>;

  return {
    totalSeconds: users.reduce((total, row) => total + row.seconds, 0),
    users,
    issues: issues.map((row) => ({
      ...row,
      key: `${context.project.key}-${row.number}`,
    })),
  };
}
