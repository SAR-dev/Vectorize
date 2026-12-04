import type { Database } from "@app/db";
import { issueFieldValues, issues, pages, projectFields } from "@app/db";
import { and, asc, eq, gt, inArray, sql } from "drizzle-orm";
import { tokenizeForSearch } from "./tokenize";

export type ReindexResult = {
  issues: number;
  pages: number;
};

type ReindexInput = {
  batchSize?: number;
  onProgress?: (result: ReindexResult) => void;
};

async function reindexIssues(db: Database, batchSize: number, result: ReindexResult) {
  let lastId: string | null = null;

  for (;;) {
    const rows = await db
      .select({ id: issues.id, title: issues.title, bodyText: issues.bodyText })
      .from(issues)
      .where(lastId ? gt(issues.id, lastId) : undefined)
      .orderBy(asc(issues.id))
      .limit(batchSize);

    if (rows.length === 0) {
      break;
    }

    const ids = rows.map((row) => row.id);
    const customRows = await db
      .select({ issueId: issueFieldValues.issueId, value: issueFieldValues.value })
      .from(issueFieldValues)
      .innerJoin(projectFields, eq(projectFields.id, issueFieldValues.fieldId))
      .where(
        and(
          inArray(issueFieldValues.issueId, ids),
          inArray(projectFields.type, ["text", "textarea", "url"]),
        ),
      );

    const customByIssue = new Map<string, string[]>();
    for (const row of customRows) {
      if (typeof row.value !== "string") {
        continue;
      }
      const list = customByIssue.get(row.issueId) ?? [];
      list.push(row.value);
      customByIssue.set(row.issueId, list);
    }

    const values = rows.map((row) => {
      const searchBody = [row.bodyText, ...(customByIssue.get(row.id) ?? [])]
        .filter(Boolean)
        .join(" ");
      return sql`(${row.id}::uuid, ${tokenizeForSearch(row.title)}, ${tokenizeForSearch(searchBody)})`;
    });

    await db.execute(sql`
      update issues as target
      set search_title = source.search_title,
          search_body = source.search_body
      from (values ${sql.join(values, sql`, `)}) as source(id, search_title, search_body)
      where target.id = source.id
    `);

    result.issues += rows.length;
    lastId = rows.at(-1)?.id ?? null;
  }
}

async function reindexPages(db: Database, batchSize: number, result: ReindexResult) {
  let lastId: string | null = null;

  for (;;) {
    const rows = await db
      .select({ id: pages.id, title: pages.title, bodyText: pages.bodyText })
      .from(pages)
      .where(lastId ? gt(pages.id, lastId) : undefined)
      .orderBy(asc(pages.id))
      .limit(batchSize);

    if (rows.length === 0) {
      break;
    }

    const values = rows.map(
      (row) =>
        sql`(${row.id}::uuid, ${tokenizeForSearch(row.title)}, ${tokenizeForSearch(row.bodyText)})`,
    );

    await db.execute(sql`
      update pages as target
      set search_title = source.search_title,
          search_body = source.search_body
      from (values ${sql.join(values, sql`, `)}) as source(id, search_title, search_body)
      where target.id = source.id
    `);

    result.pages += rows.length;
    lastId = rows.at(-1)?.id ?? null;
  }
}

/**
 * Rebuilds every application-tokenized search column. Safe to run repeatedly; running twice writes
 * the same values. Deleted rows are included so restoring a trashed page/issue stays searchable.
 */
export async function reindexSearch(
  db: Database,
  input: ReindexInput = {},
): Promise<ReindexResult> {
  const batchSize = Math.min(Math.max(input.batchSize ?? 1_000, 1), 5_000);
  const result: ReindexResult = { issues: 0, pages: 0 };

  await reindexIssues(db, batchSize, result);
  input.onProgress?.(result);
  await reindexPages(db, batchSize, result);
  input.onProgress?.(result);

  return result;
}
