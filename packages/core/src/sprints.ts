import { type Database, issues, sprintDailyStats, sprints, statuses } from "@app/db";
import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

type SprintExecutor = Pick<Database, "select">;

async function requireSprintAccess(
  executor: SprintExecutor,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  const project = await resolveProjectContext(executor, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  assertCan(project.access, "move_content");
  return project;
}

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function assertSprintDates(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
) {
  if (startDate && endDate && endDate < startDate) {
    throw new AppError("BAD_REQUEST", "Sprint end date cannot be before its start date", {
      reason: "SPRINT_DATES",
    });
  }
}

export async function createSprint(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    name: string;
    goal?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  },
) {
  await requireSprintAccess(tx, input);
  const name = input.name.trim();

  if (!name) {
    throw new AppError("BAD_REQUEST", "Sprint name is required");
  }
  assertSprintDates(input.startDate, input.endDate);

  const [created] = await tx
    .insert(sprints)
    .values({
      id: newId(),
      projectId: input.projectId,
      name,
      goal: input.goal ?? null,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      state: "planned",
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the sprint");
  }

  return created;
}

export async function updateSprint(
  tx: Transaction,
  input: {
    sprintId: string;
    actorId: string;
    instanceAdmin: boolean;
    name?: string;
    goal?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  },
) {
  const [sprint] = await tx.select().from(sprints).where(eq(sprints.id, input.sprintId)).limit(1);

  if (!sprint) {
    throw new AppError("NOT_FOUND", "Sprint not found");
  }

  await requireSprintAccess(tx, {
    projectId: sprint.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (input.name !== undefined && !input.name.trim()) {
    throw new AppError("BAD_REQUEST", "Sprint name is required");
  }
  assertSprintDates(
    input.startDate !== undefined ? input.startDate : sprint.startDate,
    input.endDate !== undefined ? input.endDate : sprint.endDate,
  );

  const [updated] = await tx
    .update(sprints)
    .set({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.goal !== undefined ? { goal: input.goal } : {}),
      ...(input.startDate !== undefined ? { startDate: input.startDate } : {}),
      ...(input.endDate !== undefined ? { endDate: input.endDate } : {}),
    })
    .where(eq(sprints.id, sprint.id))
    .returning();

  return updated;
}

export async function startSprint(
  tx: Transaction,
  input: {
    sprintId: string;
    actorId: string;
    instanceAdmin: boolean;
    goal?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  },
) {
  const [sprint] = await tx.select().from(sprints).where(eq(sprints.id, input.sprintId)).limit(1);

  if (!sprint) {
    throw new AppError("NOT_FOUND", "Sprint not found");
  }

  await requireSprintAccess(tx, {
    projectId: sprint.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (sprint.state !== "planned") {
    throw new AppError("CONFLICT", "Only a planned sprint can start");
  }

  const [alreadyActive] = await tx
    .select({ id: sprints.id })
    .from(sprints)
    .where(and(eq(sprints.projectId, sprint.projectId), eq(sprints.state, "active")))
    .limit(1);

  if (alreadyActive) {
    throw new AppError("CONFLICT", "This project already has an active sprint");
  }

  const today = new Date().toISOString().slice(0, 10);
  const startDate = input.startDate ?? sprint.startDate ?? today;
  const endDate = input.endDate ?? sprint.endDate ?? addDays(startDate, 14);
  assertSprintDates(startDate, endDate);

  const [started] = await tx
    .update(sprints)
    .set({
      state: "active",
      startedAt: new Date(),
      startDate,
      endDate,
      ...(input.goal !== undefined ? { goal: input.goal } : {}),
    })
    .where(eq(sprints.id, sprint.id))
    .returning();

  if (!started) {
    throw new AppError("INTERNAL", "Could not start the sprint");
  }

  await recordSprintSnapshot(tx, sprint.id);
  return started;
}

export async function completeSprint(
  tx: Transaction,
  input: {
    sprintId: string;
    actorId: string;
    instanceAdmin: boolean;
    destination: "backlog" | "next" | "new";
    newSprintName?: string;
  },
) {
  const [sprint] = await tx.select().from(sprints).where(eq(sprints.id, input.sprintId)).limit(1);

  if (!sprint) {
    throw new AppError("NOT_FOUND", "Sprint not found");
  }

  await requireSprintAccess(tx, {
    projectId: sprint.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (sprint.state !== "active") {
    throw new AppError("CONFLICT", "Only the active sprint can be completed");
  }

  let destinationSprintId: string | null = null;

  if (input.destination === "next") {
    const [next] = await tx
      .select({ id: sprints.id })
      .from(sprints)
      .where(and(eq(sprints.projectId, sprint.projectId), eq(sprints.state, "planned")))
      .orderBy(desc(sprints.startDate))
      .limit(1);

    destinationSprintId =
      next?.id ??
      (
        await tx
          .insert(sprints)
          .values({
            id: newId(),
            projectId: sprint.projectId,
            name: `Next after ${sprint.name}`,
            state: "planned",
          })
          .returning({ id: sprints.id })
      )[0]?.id ??
      null;
  }

  if (input.destination === "new") {
    const [created] = await tx
      .insert(sprints)
      .values({
        id: newId(),
        projectId: sprint.projectId,
        name: input.newSprintName?.trim() || `Next after ${sprint.name}`,
        state: "planned",
      })
      .returning({ id: sprints.id });

    destinationSprintId = created?.id ?? null;
  }

  const openIssues = await tx
    .select({ id: issues.id })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .where(
      and(
        eq(issues.sprintId, sprint.id),
        eq(issues.projectId, sprint.projectId),
        isNull(issues.deletedAt),
        ne(statuses.category, "done"),
      ),
    );

  for (const issue of openIssues) {
    await tx
      .update(issues)
      .set({ sprintId: destinationSprintId, updatedAt: new Date() })
      .where(eq(issues.id, issue.id));
  }

  await recordSprintSnapshot(tx, sprint.id);

  const [closed] = await tx
    .update(sprints)
    .set({ state: "closed", closedAt: new Date() })
    .where(eq(sprints.id, sprint.id))
    .returning();

  return { sprint: closed, movedIssues: openIssues.length, destinationSprintId };
}

export async function deleteSprint(
  tx: Transaction,
  input: { sprintId: string; actorId: string; instanceAdmin: boolean },
) {
  const [sprint] = await tx.select().from(sprints).where(eq(sprints.id, input.sprintId)).limit(1);

  if (!sprint) {
    throw new AppError("NOT_FOUND", "Sprint not found");
  }

  await requireSprintAccess(tx, {
    projectId: sprint.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (sprint.state === "active") {
    throw new AppError("CONFLICT", "Complete the active sprint before deleting it");
  }

  await tx.update(issues).set({ sprintId: null }).where(eq(issues.sprintId, sprint.id));
  await tx.delete(sprints).where(eq(sprints.id, sprint.id));
}

export async function recordSprintSnapshot(
  tx: Transaction,
  sprintId: string,
  day = new Date().toISOString().slice(0, 10),
) {
  const [scope] = await tx
    .select({
      estimate: sql<string>`coalesce(sum(${issues.estimate}), 0)`,
      count: sql<number>`count(*)::int`,
    })
    .from(issues)
    .where(and(eq(issues.sprintId, sprintId), isNull(issues.deletedAt)));

  const [remaining] = await tx
    .select({
      estimate: sql<string>`coalesce(sum(${issues.estimate}), 0)`,
      count: sql<number>`count(*)::int`,
    })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .where(
      and(eq(issues.sprintId, sprintId), isNull(issues.deletedAt), ne(statuses.category, "done")),
    );

  await tx
    .insert(sprintDailyStats)
    .values({
      sprintId,
      day,
      scope: scope?.estimate ?? "0",
      remaining: remaining?.estimate ?? "0",
      issueCount: scope?.count ?? 0,
      remainingCount: remaining?.count ?? 0,
    })
    .onConflictDoUpdate({
      target: [sprintDailyStats.sprintId, sprintDailyStats.day],
      set: {
        scope: scope?.estimate ?? "0",
        remaining: remaining?.estimate ?? "0",
        issueCount: scope?.count ?? 0,
        remainingCount: remaining?.count ?? 0,
      },
    });
}

export async function getActiveSprint(db: Database, projectId: string) {
  const [active] = await db
    .select()
    .from(sprints)
    .where(and(eq(sprints.projectId, projectId), eq(sprints.state, "active")))
    .limit(1);

  return active ?? null;
}
