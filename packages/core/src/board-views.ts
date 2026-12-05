import { boardViews, type Database } from "@app/db";
import { and, asc, eq, or } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { type BoardSwimlane, resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

async function requireView(
  db: Pick<Database, "select">,
  input: { projectId: string; userId: string; instanceAdmin: boolean },
) {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.userId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "view");
}

export async function listBoardViews(
  db: Pick<Database, "select">,
  input: { projectId: string; userId: string; instanceAdmin: boolean },
) {
  await requireView(db, input);
  return db
    .select()
    .from(boardViews)
    .where(
      and(
        eq(boardViews.projectId, input.projectId),
        or(eq(boardViews.userId, input.userId), eq(boardViews.shared, true)),
      ),
    )
    .orderBy(asc(boardViews.name));
}

export async function saveBoardView(
  tx: Transaction,
  input: {
    projectId: string;
    userId: string;
    instanceAdmin: boolean;
    name: string;
    swimlane: BoardSwimlane;
    hiddenStatusIds: string[];
    shared?: boolean;
  },
) {
  await requireView(tx, input);
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "View name is required", { reason: "NAME_REQUIRED" });
  }
  if (name.length > 60) {
    throw new AppError("BAD_REQUEST", "View name is too long");
  }
  if (!["none", "assignee", "priority", "epic"].includes(input.swimlane)) {
    throw new AppError("BAD_REQUEST", "Invalid board swimlane");
  }

  const [existing] = await tx
    .select()
    .from(boardViews)
    .where(
      and(
        eq(boardViews.projectId, input.projectId),
        eq(boardViews.userId, input.userId),
        eq(boardViews.name, name),
      ),
    )
    .limit(1);

  if (existing) {
    const [updated] = await tx
      .update(boardViews)
      .set({
        swimlane: input.swimlane,
        hiddenStatusIds: [...new Set(input.hiddenStatusIds)],
        shared: input.shared ?? existing.shared,
      })
      .where(eq(boardViews.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await tx
    .insert(boardViews)
    .values({
      id: newId(),
      userId: input.userId,
      projectId: input.projectId,
      name,
      swimlane: input.swimlane,
      hiddenStatusIds: [...new Set(input.hiddenStatusIds)],
      shared: input.shared ?? false,
    })
    .returning();
  if (!created) {
    throw new AppError("INTERNAL", "Could not save the board view");
  }
  return created;
}

export async function deleteBoardView(
  tx: Transaction,
  input: { projectId: string; userId: string; instanceAdmin: boolean; viewId: string },
) {
  await requireView(tx, input);
  const [removed] = await tx
    .delete(boardViews)
    .where(
      and(
        eq(boardViews.id, input.viewId),
        eq(boardViews.projectId, input.projectId),
        eq(boardViews.userId, input.userId),
      ),
    )
    .returning({ id: boardViews.id });
  if (!removed) {
    throw new AppError("NOT_FOUND", "Board view not found");
  }
  return { ok: true as const };
}
