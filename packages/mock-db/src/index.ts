import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tokenizeForSearch } from "@app/core/search-tokenize";
import * as schema from "@app/db/schema";
import { PGlite } from "@electric-sql/pglite";
import { citext } from "@electric-sql/pglite/contrib/citext";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { drizzle } from "drizzle-orm/pglite";
import { uuidv7 } from "uuidv7";

const migrationsFolder = resolve(dirname(fileURLToPath(import.meta.url)), "../../db/migrations");

function pageBody(title: string, paragraphs: string[], level = 1) {
  return {
    type: "doc",
    content: [
      {
        type: "heading",
        attrs: { level },
        content: [{ type: "text", text: title }],
      },
      ...paragraphs.map((text) => ({
        type: "paragraph",
        content: [{ type: "text", text }],
      })),
    ],
  };
}

async function migrate(client: PGlite): Promise<void> {
  await client.exec("create extension if not exists citext");
  await client.exec("create extension if not exists pg_trgm");

  const files = readdirSync(migrationsFolder)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    await client.exec(readFileSync(`${migrationsFolder}/${file}`, "utf8"));
  }
}

async function seed(
  db: ReturnType<typeof drizzle<typeof schema>>,
  adminEmail: string,
): Promise<void> {
  const adminId = uuidv7();
  const sessionId = uuidv7();
  const projectId = uuidv7();
  const todoId = uuidv7();
  const inProgressId = uuidv7();
  const doneId = uuidv7();
  const spaceId = uuidv7();
  const welcomeId = uuidv7();
  const designId = uuidv7();
  const apiId = uuidv7();
  const locale = process.env.DEFAULT_LOCALE === "ja" ? "ja" : "en";
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 86_400_000);

  await db.insert(schema.users).values({
    id: adminId,
    email: adminEmail,
    name: (adminEmail.split("@")[0] ?? "Admin")
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" "),
    isAdmin: true,
    status: "active",
    locale,
  });

  await db.insert(schema.sessions).values({
    id: sessionId,
    userId: adminId,
    tokenHash: Buffer.from("vectorize-mock-session"),
    expiresAt,
    userAgent: "Vectorize mock server",
    mfaPending: false,
  });

  await db.insert(schema.projects).values({
    id: projectId,
    key: "DEMO",
    name: "Demo project",
    description: "A seeded project for UI development and screenshots.",
    defaultRole: "editor",
    issueCounter: 6,
  });

  const demoIssueTypes = await db
    .insert(schema.projectIssueTypes)
    .values(
      [
        { key: "epic", name: "Epic", baseType: "epic" as const, icon: "epic", position: 0 },
        { key: "story", name: "Story", baseType: "story" as const, icon: "story", position: 1 },
        {
          key: "task",
          name: "Task",
          baseType: "task" as const,
          icon: "task",
          position: 2,
          isDefault: true,
        },
        { key: "bug", name: "Bug", baseType: "bug" as const, icon: "bug", position: 3 },
        {
          key: "subtask",
          name: "Subtask",
          baseType: "subtask" as const,
          icon: "subtask",
          position: 4,
        },
      ].map((type) => ({ ...type, id: uuidv7(), projectId })),
    )
    .returning();

  const demoTaskType = demoIssueTypes.find((type) => type.key === "task");
  if (!demoTaskType) {
    throw new Error("Mock project has no task issue type");
  }

  await db.insert(schema.statuses).values([
    {
      id: todoId,
      projectId,
      name: "To Do",
      category: "todo",
      position: 0,
      isInitial: true,
    },
    {
      id: inProgressId,
      projectId,
      name: "In Progress",
      category: "in_progress",
      position: 1,
    },
    {
      id: doneId,
      projectId,
      name: "Done",
      category: "done",
      position: 2,
    },
  ]);

  await db.insert(schema.transitions).values(
    [todoId, inProgressId, doneId].map((toStatusId) => ({
      id: uuidv7(),
      projectId,
      name: null,
      fromStatusId: null,
      toStatusId,
    })),
  );

  await db.insert(schema.memberships).values([
    {
      id: uuidv7(),
      userId: adminId,
      resourceType: "project",
      resourceId: projectId,
      role: "admin",
    },
    {
      id: uuidv7(),
      userId: adminId,
      resourceType: "space",
      resourceId: spaceId,
      role: "admin",
    },
  ]);

  const issues = [
    {
      title: "請求書エクスポートの改善",
      body: "CSV と PDF の両方で日本語の請求書を出力できるようにする。",
      statusId: inProgressId,
      priority: "high" as const,
      dueDate: "2026-12-18",
    },
    {
      title: "Onboarding checklist for new teammates",
      body: "A short checklist covering accounts, projects, and the first issue.",
      statusId: todoId,
      priority: "medium" as const,
      dueDate: null,
    },
    {
      title: "検索の日本語トークン化",
      body: "システム設計書を設計・設計書・ｼｽﾃﾑで検索できることを確認する。",
      statusId: todoId,
      priority: "highest" as const,
      dueDate: null,
    },
    {
      title: "Board keyboard navigation",
      body: "Move cards between columns without a pointer.",
      statusId: todoId,
      priority: "low" as const,
      dueDate: null,
    },
    {
      title: "Prepare the pilot migration guide",
      body: "Document what is imported from Confluence and what becomes a warning.",
      statusId: doneId,
      priority: "medium" as const,
      dueDate: null,
    },
    {
      title: "通知メールのダイジェスト",
      body: "Digest is a cut-line item; in-app notifications still work.",
      statusId: doneId,
      priority: "low" as const,
      dueDate: null,
    },
  ];

  await db.insert(schema.issues).values(
    issues.map((issue, index) => ({
      id: uuidv7(),
      projectId,
      number: index + 1,
      type: "task" as const,
      issueTypeId: demoTaskType.id,
      title: issue.title,
      bodyText: issue.body,
      body: pageBody(issue.title, [issue.body], 2),
      statusId: issue.statusId,
      reporterId: adminId,
      assigneeId: index % 2 === 0 ? adminId : null,
      priority: issue.priority,
      rank: `a${index}`,
      dueDate: issue.dueDate,
      searchTitle: tokenizeForSearch(issue.title),
      searchBody: tokenizeForSearch(issue.body),
    })),
  );

  await db.insert(schema.spaces).values({
    id: spaceId,
    key: "DOCS",
    name: "Documentation",
    description: "Product and engineering knowledge for the demo workspace.",
    defaultRole: "viewer",
  });

  await db.insert(schema.pages).values([
    {
      id: welcomeId,
      spaceId,
      title: "Welcome to Vectorize",
      bodyText:
        "Vectorize combines issue tracking and a wiki. Start with the demo project, then create a space for your team.",
      body: pageBody("Welcome to Vectorize", [
        "Vectorize combines issue tracking and a wiki. Start with the demo project, then create a space for your team.",
      ]),
      rank: "a0",
      createdBy: adminId,
      updatedBy: adminId,
      searchTitle: tokenizeForSearch("Welcome to Vectorize"),
      searchBody: tokenizeForSearch(
        "Vectorize combines issue tracking and a wiki. Start with the demo project, then create a space for your team.",
      ),
    },
    {
      id: designId,
      spaceId,
      title: "システム設計書の更新",
      bodyText:
        "システム設計書の更新では、設計方針とAPIの境界を整理します。設計レビューの手順も記載します。",
      body: pageBody("システム設計書の更新", [
        "システム設計書の更新では、設計方針とAPIの境界を整理します。設計レビューの手順も記載します。",
      ]),
      rank: "a1",
      createdBy: adminId,
      updatedBy: adminId,
      searchTitle: tokenizeForSearch("システム設計書の更新"),
      searchBody: tokenizeForSearch(
        "システム設計書の更新では、設計方針とAPIの境界を整理します。設計レビューの手順も記載します。",
      ),
    },
    {
      id: apiId,
      spaceId,
      parentId: designId,
      title: "API 設計メモ",
      bodyText: "認証、検索、添付ファイルのAPI設計をまとめます。",
      body: pageBody("API 設計メモ", ["認証、検索、添付ファイルのAPI設計をまとめます。"], 2),
      rank: "a0",
      createdBy: adminId,
      updatedBy: adminId,
      searchTitle: tokenizeForSearch("API 設計メモ"),
      searchBody: tokenizeForSearch("認証、検索、添付ファイルのAPI設計をまとめます。"),
    },
  ]);
}

/**
 * Core services use `postgres-js` semantics, where `db.execute()` returns the row array.
 * PGlite returns a query result object, so expose the same shape without changing core code.
 */
function postgresJsCompatible<T extends object>(db: T): T {
  return new Proxy(db, {
    get(target, property, receiver) {
      if (property === "execute") {
        return async (...args: unknown[]) => {
          const result = await (
            target as unknown as { execute: (...input: unknown[]) => Promise<unknown> }
          ).execute(...args);

          if (Array.isArray(result)) {
            return result;
          }

          if (
            result &&
            typeof result === "object" &&
            "rows" in result &&
            Array.isArray((result as { rows?: unknown }).rows)
          ) {
            return (result as { rows: unknown[] }).rows;
          }

          return result;
        };
      }

      if (property === "transaction") {
        return async (callback: (tx: unknown) => Promise<unknown>, ...rest: unknown[]) =>
          (
            target as unknown as {
              transaction: (
                fn: (tx: unknown) => Promise<unknown>,
                ...options: unknown[]
              ) => Promise<unknown>;
            }
          ).transaction((tx) => callback(postgresJsCompatible(tx as object)), ...rest);
      }

      const value = Reflect.get(target, property, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

export async function createMockDatabase(adminEmail = "admin@example.com") {
  const client = await PGlite.create({
    extensions: { citext, pg_trgm },
  });
  await migrate(client);

  const db = drizzle(client, { schema });
  await seed(db, adminEmail);

  return { db: postgresJsCompatible(db), client };
}
