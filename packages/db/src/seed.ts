import { and, eq } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { createDatabase } from "./client";
import { seedProjectIssueTypes } from "./issue-types";
import { loadRootEnv } from "./load-env";
import {
  issues,
  memberships,
  pages,
  projectIssueTypes,
  projects,
  spaces,
  statuses,
  transitions,
  users,
} from "./schema";

async function seed(): Promise<void> {
  loadRootEnv();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const { db, sql } = createDatabase(databaseUrl, { max: 1 });

  try {
    const email = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";
    const name = email.split("@")[0] ?? "Admin";

    const [admin] = await db
      .insert(users)
      .values({
        id: uuidv7(),
        email,
        name,
        isAdmin: true,
        status: "active",
        locale: process.env.DEFAULT_LOCALE === "ja" ? "ja" : "en",
      })
      .onConflictDoNothing({ target: users.email })
      .returning();

    const existingAdmin =
      admin ?? (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];

    if (!existingAdmin) {
      throw new Error("Could not create or find the initial admin user");
    }

    const existingProject = (
      await db.select({ id: projects.id }).from(projects).where(eq(projects.key, "DEMO")).limit(1)
    )[0];

    if (!existingProject) {
      await db.transaction(async (tx) => {
        const projectId = uuidv7();
        const todoId = uuidv7();
        const inProgressId = uuidv7();
        const doneId = uuidv7();

        await tx.insert(projects).values({
          id: projectId,
          key: "DEMO",
          name: "Demo project",
          description: "Seed data for local development",
          defaultRole: "editor",
        });

        await seedProjectIssueTypes(tx, projectId);

        await tx.insert(statuses).values([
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
          { id: doneId, projectId, name: "Done", category: "done", position: 2 },
        ]);

        await tx.insert(transitions).values(
          [todoId, inProgressId, doneId].map((toStatusId) => ({
            id: uuidv7(),
            projectId,
            name: null,
            fromStatusId: null,
            toStatusId,
          })),
        );

        await tx.insert(memberships).values({
          id: uuidv7(),
          userId: existingAdmin.id,
          resourceType: "project",
          resourceId: projectId,
          role: "admin",
        });
      });
    }

    const existingSpace = (
      await db.select({ id: spaces.id }).from(spaces).where(eq(spaces.key, "DOCS")).limit(1)
    )[0];

    if (!existingSpace) {
      await db.transaction(async (tx) => {
        const spaceId = uuidv7();
        const welcomeId = uuidv7();
        const designId = uuidv7();
        const apiId = uuidv7();

        await tx.insert(spaces).values({
          id: spaceId,
          key: "DOCS",
          name: "Documentation",
          description: "Product and engineering knowledge for the demo workspace.",
          defaultRole: "viewer",
        });
        await tx.insert(memberships).values({
          id: uuidv7(),
          userId: existingAdmin.id,
          resourceType: "space",
          resourceId: spaceId,
          role: "admin",
        });

        await tx.insert(pages).values([
          {
            id: welcomeId,
            spaceId,
            title: "Welcome to Vectorize",
            bodyText:
              "Vectorize combines issue tracking and a wiki. Start with the demo project, then create a space for your team.",
            body: {
              type: "doc",
              content: [
                {
                  type: "heading",
                  attrs: { level: 1 },
                  content: [{ type: "text", text: "Welcome to Vectorize" }],
                },
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "Vectorize combines issue tracking and a wiki. Start with the demo project, then create a space for your team.",
                    },
                  ],
                },
              ],
            },
            rank: "a0",
            createdBy: existingAdmin.id,
            updatedBy: existingAdmin.id,
          },
          {
            id: designId,
            spaceId,
            title: "システム設計書の更新",
            bodyText:
              "システム設計書の更新では、設計方針とAPIの境界を整理します。設計レビューの手順も記載します。",
            body: {
              type: "doc",
              content: [
                {
                  type: "heading",
                  attrs: { level: 1 },
                  content: [{ type: "text", text: "システム設計書の更新" }],
                },
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "システム設計書の更新では、設計方針とAPIの境界を整理します。設計レビューの手順も記載します。",
                    },
                  ],
                },
              ],
            },
            rank: "a1",
            createdBy: existingAdmin.id,
            updatedBy: existingAdmin.id,
          },
          {
            id: apiId,
            spaceId,
            parentId: designId,
            title: "API 設計メモ",
            bodyText: "認証、検索、添付ファイルのAPI設計をまとめます。",
            body: {
              type: "doc",
              content: [
                {
                  type: "heading",
                  attrs: { level: 2 },
                  content: [{ type: "text", text: "API 設計メモ" }],
                },
                {
                  type: "paragraph",
                  content: [
                    {
                      type: "text",
                      text: "認証、検索、添付ファイルのAPI設計をまとめます。",
                    },
                  ],
                },
              ],
            },
            rank: "a0",
            createdBy: existingAdmin.id,
            updatedBy: existingAdmin.id,
          },
        ]);
      });
    }

    const demoProject = (
      await db.select().from(projects).where(eq(projects.key, "DEMO")).limit(1)
    )[0];

    if (demoProject) {
      const demoIssues = await db
        .select({ id: issues.id })
        .from(issues)
        .where(eq(issues.projectId, demoProject.id))
        .limit(1);

      if (demoIssues.length === 0) {
        const [demoTaskType] = await db
          .select({ id: projectIssueTypes.id })
          .from(projectIssueTypes)
          .where(
            and(eq(projectIssueTypes.projectId, demoProject.id), eq(projectIssueTypes.key, "task")),
          )
          .limit(1);

        if (!demoTaskType) {
          throw new Error("Demo project has no task issue type");
        }

        const demoStatuses = await db
          .select()
          .from(statuses)
          .where(eq(statuses.projectId, demoProject.id));
        const byName = (name: string) => demoStatuses.find((status) => status.name === name);
        const fallbackStatus = demoStatuses[0]?.id;
        if (!fallbackStatus) {
          throw new Error("Demo project has no statuses");
        }

        await db.insert(issues).values(
          [
            {
              title: "請求書エクスポートの改善",
              bodyText: "CSV と PDF の両方で日本語の請求書を出力できるようにする。",
              status: "In Progress",
              priority: "high" as const,
            },
            {
              title: "Onboarding checklist for new teammates",
              bodyText: "A short checklist covering accounts, projects, and the first issue.",
              status: "To Do",
              priority: "medium" as const,
            },
            {
              title: "検索の日本語トークン化",
              bodyText: "システム設計書を設計・設計書・ｼｽﾃﾑで検索できることを確認する。",
              status: "To Do",
              priority: "highest" as const,
            },
            {
              title: "Board keyboard navigation",
              bodyText: "Move cards between columns without a pointer.",
              status: "To Do",
              priority: "low" as const,
            },
            {
              title: "Prepare the pilot migration guide",
              bodyText: "Document what is imported from Confluence and what becomes a warning.",
              status: "Done",
              priority: "medium" as const,
            },
            {
              title: "通知メールのダイジェスト",
              bodyText: "Digest is a cut-line item; in-app notifications still work.",
              status: "Done",
              priority: "low" as const,
            },
          ].map((issue, index) => ({
            id: uuidv7(),
            projectId: demoProject.id,
            number: index + 1,
            type: "task" as const,
            issueTypeId: demoTaskType.id,
            title: issue.title,
            bodyText: issue.bodyText,
            statusId: byName(issue.status)?.id ?? fallbackStatus,
            reporterId: existingAdmin.id,
            assigneeId: index % 2 === 0 ? existingAdmin.id : null,
            priority: issue.priority,
            rank: `a${index}`,
            dueDate: index === 0 ? "2026-12-18" : null,
          })),
        );
        await db.update(projects).set({ issueCounter: 6 }).where(eq(projects.id, demoProject.id));
      }
    }

    console.log(`Seeded admin ${existingAdmin.email}`);
    console.log("Demo project: DEMO");
    console.log("Demo space: DOCS");
  } finally {
    await sql.end();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
