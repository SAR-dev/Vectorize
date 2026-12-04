import { and, eq } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { createDatabase } from "./client";
import { seedProjectIssueTypes } from "./issue-types";
import { loadRootEnv } from "./load-env";
import {
  issues,
  memberships,
  projectIssueTypes,
  projects,
  statuses,
  transitions,
  users,
} from "./schema";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE = BigInt(ALPHABET.length);
const WIDTH = 12;

function rankFor(index: number): string {
  let value = BigInt(index);
  let rank = "";

  while (value > 0n) {
    rank = `${ALPHABET[Number(value % BASE)]}${rank}`;
    value /= BASE;
  }

  return rank.padStart(WIDTH, "0");
}

async function seedLarge(): Promise<void> {
  loadRootEnv();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  const countArg = process.argv.indexOf("--count");
  const count = Math.max(
    1,
    Number(countArg >= 0 ? process.argv[countArg + 1] : process.env.SEED_LARGE_COUNT) || 100_000,
  );
  const { db, sql } = createDatabase(databaseUrl, { max: 1 });
  const started = Date.now();

  try {
    const email = "perf@example.com";
    const [user] = await db
      .insert(users)
      .values({
        id: uuidv7(),
        email,
        name: "Performance User",
        isAdmin: true,
        status: "active",
      })
      .onConflictDoUpdate({
        target: users.email,
        set: { isAdmin: true, status: "active" },
      })
      .returning();

    if (!user) {
      throw new Error("Could not create the performance user");
    }

    let [project] = await db.select().from(projects).where(eq(projects.key, "PERF")).limit(1);

    if (!project) {
      [project] = await db
        .insert(projects)
        .values({
          id: uuidv7(),
          key: "PERF",
          name: "Performance project",
          description: "Large seed for list, board, and search profiling",
          defaultRole: "viewer",
          estimateUnit: "points",
        })
        .returning();
    }

    if (!project) {
      throw new Error("Could not create the performance project");
    }

    const existingStatuses = await db
      .select()
      .from(statuses)
      .where(eq(statuses.projectId, project.id));

    let workflowStatuses = existingStatuses;

    if (workflowStatuses.length === 0) {
      workflowStatuses = await db
        .insert(statuses)
        .values([
          {
            id: uuidv7(),
            projectId: project.id,
            name: "To Do",
            category: "todo",
            position: 0,
            isInitial: true,
          },
          {
            id: uuidv7(),
            projectId: project.id,
            name: "In Progress",
            category: "in_progress",
            position: 1,
          },
          {
            id: uuidv7(),
            projectId: project.id,
            name: "Done",
            category: "done",
            position: 2,
          },
        ])
        .returning();

      await db.insert(transitions).values(
        workflowStatuses.map((status) => ({
          id: uuidv7(),
          projectId: project.id,
          name: null,
          fromStatusId: null,
          toStatusId: status.id,
        })),
      );
    }

    await db
      .insert(memberships)
      .values({
        id: uuidv7(),
        userId: user.id,
        resourceType: "project",
        resourceId: project.id,
        role: "admin",
      })
      .onConflictDoNothing();

    let [taskType] = await db
      .select({ id: projectIssueTypes.id })
      .from(projectIssueTypes)
      .where(and(eq(projectIssueTypes.projectId, project.id), eq(projectIssueTypes.key, "task")))
      .limit(1);

    if (!taskType) {
      const seeded = await db.transaction((tx) => seedProjectIssueTypes(tx, project.id));
      const seededTask = seeded.find((type) => type.key === "task");
      if (seededTask) {
        taskType = { id: seededTask.id };
      }
    }

    if (!taskType) {
      throw new Error("Performance project has no task issue type");
    }

    const existing = await db
      .select({ number: issues.number })
      .from(issues)
      .where(eq(issues.projectId, project.id))
      .orderBy(issues.number);

    if (existing.length >= count) {
      console.log(`PERF already has ${existing.length} issues; nothing to seed`);
      return;
    }

    const startNumber = existing.length + 1;
    const priorities = ["lowest", "low", "medium", "high", "highest"] as const;
    const statusIds = workflowStatuses.map((status) => status.id);
    const batchSize = 1_000;

    for (let offset = startNumber - 1; offset < count; offset += batchSize) {
      const batch = Array.from({ length: Math.min(batchSize, count - offset) }, (_, index) => {
        const number = offset + index + 1;
        const statusId = statusIds[number % statusIds.length] ?? workflowStatuses[0]?.id;

        if (!statusId) {
          throw new Error("No workflow status available");
        }

        return {
          id: uuidv7(),
          projectId: project.id,
          number,
          type: "task" as const,
          issueTypeId: taskType.id,
          title: `Perf issue ${number} 請求書のエクスポート`,
          bodyText: `Generated issue ${number} for the 100k performance profile. 日本語の本文。`,
          statusId,
          reporterId: user.id,
          assigneeId: number % 4 === 0 ? null : user.id,
          priority: priorities[number % priorities.length] ?? "medium",
          estimate: `${(number % 8) + 1}`,
          dueDate: number % 10 === 0 ? "2026-12-31" : null,
          rank: rankFor(number),
        };
      });

      await db.insert(issues).values(batch);
    }

    await db.update(projects).set({ issueCounter: count }).where(eq(projects.id, project.id));

    console.log(
      `Seeded ${count - startNumber + 1} issues into PERF (total ${count}) in ${Math.round(
        (Date.now() - started) / 1000,
      )}s`,
    );
  } finally {
    await sql.end();
  }
}

seedLarge().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
