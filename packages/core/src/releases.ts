import { type Database, sql } from "@app/db";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { resolveProjectContext } from "./projects";

export type ReleaseRow = {
  id: string;
  name: string;
  description: string | null;
  releaseDate: string | null;
  releasedAt: Date | null;
  total: number;
  done: number;
};

export async function getReleaseHub(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<ReleaseRow[]> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) throw new AppError("NOT_FOUND", "Project not found");
  assertCan(context.access, "view");

  const rows = (await db.execute(sql`
    select v.id,
           v.name,
           v.description,
           v.release_date::text as "releaseDate",
           v.released_at as "releasedAt",
           count(i.id)::int as total,
           count(case when s.category = 'done' then 1 end)::int as done
    from project_versions v
    left join issues i
      on i.fix_version_id = v.id and i.deleted_at is null
    left join statuses s on s.id = i.status_id
    where v.project_id = ${input.projectId}::uuid
    group by v.id
    order by v.released_at nulls first, v.release_date nulls last, v.name
  `)) as unknown as Array<{
    id: string;
    name: string;
    description: string | null;
    releaseDate: string | null;
    releasedAt: Date | string | null;
    total: number;
    done: number;
  }>;

  return rows.map((row) => ({
    ...row,
    releasedAt: row.releasedAt ? new Date(row.releasedAt) : null,
  }));
}
