import type { Database } from "@app/db";
import { type SQL, sql } from "drizzle-orm";
import { normalizeForSearch } from "./normalize";
import { buildSearchQuery } from "./tokenize";

export type SearchType = "issue" | "page";

export type SearchInput = {
  query: string;
  types?: SearchType[];
  projectId?: string | null;
  spaceId?: string | null;
  assigneeId?: string | null;
  updatedAfter?: string | null;
  limit?: number;
  offset?: number;
  actorId: string;
  instanceAdmin: boolean;
};

export type SearchResult = {
  type: SearchType;
  id: string;
  title: string;
  snippet: string;
  updatedAt: Date;
  issueKey: string | null;
  issueType: string | null;
  projectKey: string | null;
  spaceKey: string | null;
  containerName: string | null;
  assigneeId: string | null;
};

export type SearchResponse = {
  items: SearchResult[];
  nextOffset: number | null;
  highlightTerms: string[];
  oneCharacterCjk: boolean;
};

type SearchRow = {
  type: SearchType;
  id: string;
  title: string;
  body_text: string | null;
  updated_at: Date | string;
  issue_number: number | null;
  issue_type: string | null;
  project_key: string | null;
  space_key: string | null;
  container_name: string | null;
  assignee_id: string | null;
  score: number | string;
};

const ISSUE_KEY_PATTERN = /^([A-Z0-9]{1,10})-(\d+)$/i;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function snippetFor(text: string | null, terms: string[]): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (!clean) {
    return "";
  }

  const normalized = normalizeForSearch(clean);
  let index = -1;
  for (const term of terms) {
    const normalizedTerm = normalizeForSearch(term);
    if (!normalizedTerm) {
      continue;
    }
    const found = normalized.indexOf(normalizedTerm);
    if (found >= 0 && (index < 0 || found < index)) {
      index = found;
    }
  }

  if (index < 0) {
    return clean.length > 180 ? `${clean.slice(0, 180)}…` : clean;
  }

  const start = Math.max(0, index - 80);
  const end = Math.min(clean.length, index + 160);
  return `${start > 0 ? "…" : ""}${clean.slice(start, end)}${end < clean.length ? "…" : ""}`;
}

function joinConditions(parts: SQL[]): SQL {
  return sql.join(parts, sql` and `);
}

export async function search(db: Database, input: SearchInput): Promise<SearchResponse> {
  const trimmed = input.query.trim();
  if (!trimmed) {
    return { items: [], nextOffset: null, highlightTerms: [], oneCharacterCjk: false };
  }

  const built = buildSearchQuery(trimmed);
  const types = input.types && input.types.length > 0 ? new Set(input.types) : null;
  const limit = clamp(input.limit ?? 20, 1, 50);
  const offset = clamp(input.offset ?? 0, 0, 1_000);
  const fetchLimit = offset + limit + 1;
  const highlightTerms = built.highlightTerms.length > 0 ? built.highlightTerms : [trimmed];

  if (!built.tsquery && !built.likeTerm) {
    return {
      items: [],
      nextOffset: null,
      highlightTerms,
      oneCharacterCjk: built.oneCharacterCjk,
    };
  }

  const tsquery = built.tsquery ? sql`to_tsquery('simple', ${built.tsquery})` : null;
  const likePattern = built.likeTerm ? `%${built.likeTerm}%` : null;
  const keyMatch = ISSUE_KEY_PATTERN.exec(trimmed);
  const keyProject = keyMatch?.[1]?.toUpperCase() ?? null;
  const keyNumber = keyMatch ? Number(keyMatch[2]) : null;

  const issueConditions: SQL[] = [sql`i.deleted_at is null`, sql`p.archived_at is null`];
  const pageConditions: SQL[] = [sql`pg.deleted_at is null`, sql`s.archived_at is null`];

  if (!input.instanceAdmin) {
    issueConditions.push(sql`(p.default_role is not null or pm.id is not null)`);
    pageConditions.push(sql`(s.default_role is not null or sm.id is not null)`);
    issueConditions.push(sql`(
      i.security_level_id is null
      or exists (
        select 1 from issue_security_members ism
        left join group_members gm
          on gm.group_id = ism.group_id and gm.user_id = ${input.actorId}::uuid
        where ism.level_id = i.security_level_id
          and (ism.user_id = ${input.actorId}::uuid or gm.user_id is not null)
      )
      or p.default_role = 'admin'
      or exists (
        select 1 from memberships admin_m
        where admin_m.resource_type = 'project'
          and admin_m.resource_id = i.project_id
          and admin_m.user_id = ${input.actorId}::uuid
          and admin_m.role = 'admin'
      )
      or exists (
        select 1 from group_resource_roles admin_gr
        join group_members admin_gm on admin_gm.group_id = admin_gr.group_id
        where admin_gr.resource_type = 'project'
          and admin_gr.resource_id = i.project_id
          and admin_gr.role = 'admin'
          and admin_gm.user_id = ${input.actorId}::uuid
      )
    )`);
  }

  if (input.projectId) {
    issueConditions.push(sql`i.project_id = ${input.projectId}::uuid`);
    pageConditions.push(sql`false`);
  }

  if (input.spaceId) {
    pageConditions.push(sql`pg.space_id = ${input.spaceId}::uuid`);
    issueConditions.push(sql`false`);
  }

  if (input.assigneeId) {
    issueConditions.push(sql`i.assignee_id = ${input.assigneeId}::uuid`);
    pageConditions.push(sql`false`);
  }

  if (input.updatedAfter) {
    const updatedAfter = new Date(input.updatedAfter);
    if (!Number.isNaN(updatedAfter.getTime())) {
      issueConditions.push(sql`i.updated_at >= ${updatedAfter.toISOString()}::timestamptz`);
      pageConditions.push(sql`pg.updated_at >= ${updatedAfter.toISOString()}::timestamptz`);
    }
  }

  if (tsquery) {
    const issueMatch =
      keyProject && keyNumber !== null
        ? sql`(i.search_vector @@ ${tsquery} or (p.key = ${keyProject} and i.number = ${keyNumber}))`
        : sql`i.search_vector @@ ${tsquery}`;
    issueConditions.push(issueMatch);
    pageConditions.push(sql`pg.search_vector @@ ${tsquery}`);
  } else if (likePattern) {
    issueConditions.push(sql`i.title ilike ${likePattern}`);
    pageConditions.push(sql`pg.title ilike ${likePattern}`);
  }

  const candidateLimit = Math.min(5_000, Math.max(1_000, offset + limit + 1));

  const issueRows =
    types && !types.has("issue")
      ? []
      : ((await db.execute(sql`
          select 'issue'::text as type,
                 candidate.id,
                 candidate.title,
                 left(candidate.body_text, 4000) as body_text,
                 candidate.updated_at,
                 candidate.issue_number,
                 candidate.issue_type,
                 candidate.project_key,
                 null::text as space_key,
                 candidate.container_name,
                 candidate.assignee_id,
                 ${
                   tsquery
                     ? sql`(
                         ts_rank_cd(candidate.search_vector, ${tsquery})
                         + case when ${keyProject ?? ""} <> '' and candidate.project_key = ${keyProject ?? ""} and candidate.issue_number = ${keyNumber ?? 0}
                             then 5 else 0 end
                         + greatest(0, 0.05 - extract(epoch from (now() - candidate.updated_at)) / 31536000.0 * 0.05)
                       )::double precision`
                     : sql`0.1::double precision`
                 } as score
          from (
            select i.id,
                   i.title,
                   i.body_text,
                   i.updated_at,
                   i.number as issue_number,
                   i.type as issue_type,
                   i.search_vector,
                   p.key as project_key,
                   p.name as container_name,
                   i.assignee_id
            from issues i
            join projects p on p.id = i.project_id
            left join memberships pm
              on pm.resource_type = 'project'
             and pm.resource_id = p.id
             and pm.user_id = ${input.actorId}::uuid
            where ${joinConditions(issueConditions)}
            order by i.updated_at desc, i.id
            limit ${candidateLimit}
          ) candidate
          order by score desc, candidate.updated_at desc, candidate.id
          limit ${fetchLimit}
        `)) as unknown as SearchRow[]);

  const pageRows =
    types && !types.has("page")
      ? []
      : ((await db.execute(sql`
          select 'page'::text as type,
                 candidate.id,
                 candidate.title,
                 left(candidate.body_text, 4000) as body_text,
                 candidate.updated_at,
                 null::int as issue_number,
                 null::text as issue_type,
                 null::text as project_key,
                 candidate.space_key,
                 candidate.container_name,
                 null::uuid as assignee_id,
                 ${
                   tsquery
                     ? sql`(
                         ts_rank_cd(candidate.search_vector, ${tsquery})
                         + case when lower(candidate.title) = ${normalizeForSearch(trimmed)} then 1 else 0 end
                         + greatest(0, 0.05 - extract(epoch from (now() - candidate.updated_at)) / 31536000.0 * 0.05)
                       )::double precision`
                     : sql`0.1::double precision`
                 } as score
          from (
            select pg.id,
                   pg.title,
                   pg.body_text,
                   pg.updated_at,
                   pg.search_vector,
                   s.key as space_key,
                   s.name as container_name
            from pages pg
            join spaces s on s.id = pg.space_id
            left join memberships sm
              on sm.resource_type = 'space'
             and sm.resource_id = s.id
             and sm.user_id = ${input.actorId}::uuid
            where ${joinConditions(pageConditions)}
            order by pg.updated_at desc, pg.id
            limit ${candidateLimit}
          ) candidate
          order by score desc, candidate.updated_at desc, candidate.id
          limit ${fetchLimit}
        `)) as unknown as SearchRow[]);

  const sortedRows = [...issueRows, ...pageRows].sort((left, right) => {
    const scoreDelta = Number(right.score) - Number(left.score);
    if (scoreDelta !== 0) {
      return scoreDelta;
    }

    const updatedDelta = new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime();
    return updatedDelta !== 0 ? updatedDelta : left.id.localeCompare(right.id);
  });

  const items = sortedRows.slice(offset, offset + limit).map<SearchResult>((row) => ({
    type: row.type,
    id: row.id,
    title: row.title,
    snippet: snippetFor(row.body_text, highlightTerms),
    updatedAt: new Date(row.updated_at),
    issueKey:
      row.project_key && row.issue_number !== null
        ? `${row.project_key}-${row.issue_number}`
        : null,
    issueType: row.issue_type,
    projectKey: row.project_key,
    spaceKey: row.space_key,
    containerName: row.container_name,
    assigneeId: row.assignee_id,
  }));
  const nextOffset = sortedRows.length > offset + limit ? offset + limit : null;

  return {
    items,
    nextOffset,
    highlightTerms,
    oneCharacterCjk: built.oneCharacterCjk && !built.tsquery,
  };
}
