import { issues } from "@app/db";
import { type SQL, sql } from "drizzle-orm";
import { AppError } from "../errors";
import { buildSearchQuery } from "../search/tokenize";
import type { IssueQuery, QueryField, QueryOperator, QueryTerm } from "./parser";

export type IssueFilterContext = {
  projectId: string;
  projectKey: string;
  actorId: string;
  now?: Date;
};

function invalidQuery(message: string): AppError {
  return new AppError("BAD_REQUEST", message, { reason: "QUERY_INVALID" });
}

function priorityRank(value: string): number {
  switch (value.toLowerCase()) {
    case "lowest":
      return 0;
    case "low":
      return 1;
    case "medium":
      return 2;
    case "high":
      return 3;
    case "highest":
      return 4;
    default:
      throw invalidQuery(`Unknown priority: ${value}`);
  }
}

function joinOr(parts: SQL[]): SQL {
  const first = parts[0];
  if (!first) {
    throw invalidQuery("Empty filter value");
  }

  return parts.length === 1 ? first : sql`(${sql.join(parts, sql` or `)})`;
}

function joinAnd(parts: SQL[]): SQL {
  const first = parts[0];
  if (!first) {
    throw invalidQuery("Empty filter");
  }

  return parts.length === 1 ? first : sql`(${sql.join(parts, sql` and `)})`;
}

function lowerEquals(column: SQL, value: string): SQL {
  return sql`lower(${column}) = ${value.toLowerCase()}`;
}

function lowerIn(column: SQL, values: string[]): SQL {
  return joinOr(values.map((value) => lowerEquals(column, value)));
}

function textMatch(value: string): SQL {
  const built = buildSearchQuery(value);
  const parts: SQL[] = [];

  if (built.tsquery) {
    parts.push(sql`${issues.searchVector} @@ to_tsquery('simple', ${built.tsquery})`);
  }
  if (built.likeTerm) {
    parts.push(sql`${issues.title} ilike ${`%${built.likeTerm}%`}`);
  }

  if (parts.length === 0) {
    return sql`false`;
  }

  return parts.length === 1 ? (parts[0] as SQL) : sql`(${sql.join(parts, sql` or `)})`;
}

function parseDateValue(value: string, now: Date): string {
  if (value === "today" || value === "now") {
    return now.toISOString().slice(0, 10);
  }

  const relative = /^([+-])(\d+)([dwmy])$/.exec(value);
  if (relative) {
    const direction = relative[1] === "-" ? -1 : 1;
    const amount = Number(relative[2]);
    const unit = relative[3];
    const offsetDays =
      unit === "d" ? amount : unit === "w" ? amount * 7 : unit === "m" ? amount * 30 : amount * 365;
    return new Date(now.getTime() + direction * offsetDays * 86_400_000).toISOString().slice(0, 10);
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  throw invalidQuery(`Invalid date value: ${value}`);
}

function dateCondition(
  column: SQL,
  isTimestamp: boolean,
  operator: QueryOperator,
  value: string,
  now: Date,
): SQL {
  const date = parseDateValue(value, now);

  if (isTimestamp) {
    if (operator === ":" || operator === "!=") {
      const condition = sql`${column}::date = ${date}`;
      return operator === ":" ? condition : sql`not (${condition})`;
    }

    return sql`${column}::date ${sql.raw(operator)} ${date}`;
  }

  return sql`${column} ${sql.raw(operator)} ${date}`;
}

function statusCategory(category: string, equals: boolean): SQL {
  return sql`exists (
    select 1 from "statuses"
    where "statuses"."id" = ${issues.statusId}
      and "statuses"."category" ${sql.raw(equals ? "=" : "<>")} ${category}
  )`;
}

function issueNumberFromKey(value: string, projectKey: string): number | null {
  const match = /^([A-Z0-9]+)-(\d+)$/i.exec(value);
  if (!match) {
    return /^\d+$/.test(value) ? Number(value) : null;
  }

  if ((match[1] ?? "").toUpperCase() !== projectKey.toUpperCase()) {
    return null;
  }

  return Number(match[2]);
}

function fieldCondition(
  term: Extract<QueryTerm, { kind: "field" }>,
  context: IssueFilterContext,
): SQL {
  const now = context.now ?? new Date();

  if (term.field === "is") {
    const conditions = term.values.map((value) => {
      switch (value.toLowerCase()) {
        case "open":
          return statusCategory("done", false);
        case "done":
          return statusCategory("done", true);
        case "overdue":
          return sql`${issues.dueDate} < current_date and ${statusCategory("done", false)}`;
        case "unassigned":
          return sql`${issues.assigneeId} is null`;
        case "blocked":
          return sql`exists (
            select 1 from "issue_links"
            where "issue_links"."target_issue_id" = ${issues.id}
              and "issue_links"."type" = 'blocks'
              and exists (
                select 1 from "issues" blocker
                join "statuses" blocker_status on blocker_status."id" = blocker."status_id"
                where blocker."id" = "issue_links"."source_issue_id"
                  and blocker."project_id" = ${issues.projectId}
                  and blocker."deleted_at" is null
                  and blocker_status."category" <> 'done'
              )
          )`;
        default:
          throw invalidQuery(`Unknown is: value ${value}`);
      }
    });

    return joinOr(conditions);
  }

  if (term.field === "created" || term.field === "updated" || term.field === "resolved") {
    const column =
      term.field === "created"
        ? issues.createdAt
        : term.field === "updated"
          ? issues.updatedAt
          : issues.resolvedAt;

    const conditions = term.values.map((value) => {
      if (term.field === "resolved" && value.toLowerCase() === "none") {
        return sql`${issues.resolvedAt} is null`;
      }
      return dateCondition(sql`${column}`, true, term.operator, value, now);
    });

    return term.operator === "!=" ? sql`not (${joinOr(conditions)})` : joinOr(conditions);
  }

  if (term.field === "due" || term.field === "start") {
    const column = term.field === "due" ? issues.dueDate : issues.startDate;
    const conditions = term.values.map((value) => {
      if (value.toLowerCase() === "none") {
        return sql`${column} is null`;
      }
      return dateCondition(sql`${column}`, false, term.operator, value, now);
    });

    return term.operator === "!=" ? sql`not (${joinOr(conditions)})` : joinOr(conditions);
  }

  if (term.field === "field") {
    const conditions = term.values.map((value) => {
      const separator = value.indexOf("=");
      if (separator <= 0) {
        throw invalidQuery("Use field:key=value for custom fields");
      }
      const key = value.slice(0, separator).trim().toLowerCase();
      const expected = value
        .slice(separator + 1)
        .trim()
        .toLowerCase();
      return sql`exists (
        select 1
        from "issue_field_values" field_value
        join "project_fields" field_def on field_def."id" = field_value."field_id"
        where field_value."issue_id" = ${issues.id}
          and field_def."project_id" = ${issues.projectId}
          and lower(field_def."key") = ${key}
          and (
            lower(coalesce(field_value."value" #>> '{}', '')) = ${expected}
            or (
              jsonb_typeof(field_value."value") = 'array'
              and exists (
                select 1
                from jsonb_array_elements_text(field_value."value") element
                where lower(element) = ${expected}
              )
            )
          )
      )`;
    });
    const condition = joinOr(conditions);
    return term.operator !== ":" ? sql`not (${condition})` : condition;
  }

  if (term.field === "status") {
    const condition = sql`exists (
      select 1 from "statuses"
      where "statuses"."id" = ${issues.statusId}
        and ${lowerIn(sql`"statuses"."name"`, term.values)}
    )`;
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  if (term.field === "type") {
    return lowerIn(sql`${issues.type}::text`, term.values);
  }

  if (term.field === "priority") {
    if (term.operator === ":" || term.operator === "!=") {
      const condition = lowerIn(sql`${issues.priority}::text`, term.values);
      return term.operator === "!=" ? sql`not (${condition})` : condition;
    }

    const value = term.values[0];
    const rank = value ? priorityRank(value) : -1;
    const column = sql`case lower(${issues.priority}::text)
      when 'lowest' then 0
      when 'low' then 1
      when 'medium' then 2
      when 'high' then 3
      when 'highest' then 4
      else -1
    end`;

    return sql`${column} ${sql.raw(term.operator)} ${rank}`;
  }

  if (term.field === "assignee" || term.field === "reporter") {
    const column = term.field === "assignee" ? issues.assigneeId : issues.reporterId;
    const conditions = term.values.map((value) => {
      const normalized = value.toLowerCase();
      if (normalized === "me" || normalized === "currentuser()") {
        return sql`${column} = ${context.actorId}`;
      }
      if (normalized === "none" || normalized === "unassigned") {
        return sql`${column} is null`;
      }
      return sql`exists (
        select 1 from "users"
        where "users"."id" = ${column}
          and (
            lower("users"."email") = ${normalized}
            or lower("users"."name") = ${normalized}
          )
      )`;
    });

    const condition = joinOr(conditions);
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  if (term.field === "project") {
    const matches = term.values.some(
      (value) => value.toUpperCase() === context.projectKey.toUpperCase(),
    );
    const condition = matches ? sql`true` : sql`false`;
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  if (term.field === "label") {
    const conditions = term.values.map((value) => {
      if (value.toLowerCase() === "none") {
        return sql`not exists (
          select 1 from "issue_labels"
          where "issue_labels"."issue_id" = ${issues.id}
        )`;
      }

      return sql`exists (
        select 1 from "issue_labels"
        where "issue_labels"."issue_id" = ${issues.id}
          and "issue_labels"."label_id" in (
            select "labels"."id" from "labels"
            where "labels"."project_id" = ${context.projectId}
              and lower("labels"."name") = ${value.toLowerCase()}
          )
      )`;
    });

    const condition = joinOr(conditions);
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  if (term.field === "sprint") {
    const conditions = term.values.map((value) => {
      const normalized = value.toLowerCase();
      if (normalized === "none" || normalized === "backlog") {
        return sql`${issues.sprintId} is null or exists (
          select 1 from "sprints"
          where "sprints"."id" = ${issues.sprintId}
            and "sprints"."state" = 'planned'
        )`;
      }
      if (normalized === "active") {
        return sql`exists (
          select 1 from "sprints"
          where "sprints"."id" = ${issues.sprintId}
            and "sprints"."state" = 'active'
        )`;
      }
      return sql`exists (
        select 1 from "sprints"
        where "sprints"."id" = ${issues.sprintId}
          and lower("sprints"."name") = ${normalized}
      )`;
    });

    const condition = joinOr(conditions);
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  if (term.field === "parent" || term.field === "epic") {
    const conditions = term.values.map((value) => {
      if (value.toLowerCase() === "none") {
        return sql`${issues.parentId} is null`;
      }

      const number = issueNumberFromKey(value, context.projectKey);
      if (number === null) {
        throw invalidQuery(`Invalid issue key: ${value}`);
      }

      return sql`${issues.parentId} in (
        select "issues"."id" from "issues"
        where "issues"."project_id" = ${context.projectId}
          and "issues"."number" = ${number}
          ${term.field === "epic" ? sql`and "issues"."type" = 'epic'` : sql``}
      )`;
    });

    const condition = joinOr(conditions);
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  if (term.field === "key") {
    const conditions = term.values.map((value) => {
      const number = issueNumberFromKey(value, context.projectKey);
      if (number === null) {
        throw invalidQuery(`Invalid issue key: ${value}`);
      }
      return sql`${issues.number} = ${number}`;
    });

    const condition = joinOr(conditions);
    return term.operator === "!=" ? sql`not (${condition})` : condition;
  }

  const exhaustive: never = term.field;
  return exhaustive;
}

export function buildIssueFilter(query: IssueQuery, context: IssueFilterContext): SQL | undefined {
  if (query.terms.length === 0) {
    return undefined;
  }

  const conditions = query.terms.map((term) => {
    const condition = term.kind === "text" ? textMatch(term.value) : fieldCondition(term, context);

    return term.negated ? sql`not (${condition})` : condition;
  });

  return joinAnd(conditions);
}

export function fieldLabel(field: QueryField): string {
  return field;
}
