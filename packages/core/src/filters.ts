import { type Database, savedFilters } from "@app/db";
import { and, desc, eq, or } from "drizzle-orm";
import { AppError } from "./errors";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

export async function listSavedFilters(
  db: Database,
  input: { ownerId: string; projectId: string },
) {
  return db
    .select()
    .from(savedFilters)
    .where(
      and(
        eq(savedFilters.projectId, input.projectId),
        or(eq(savedFilters.ownerId, input.ownerId), eq(savedFilters.shared, true)),
      ),
    )
    .orderBy(desc(savedFilters.pinned), savedFilters.name);
}

export async function createSavedFilter(
  tx: Transaction,
  input: {
    ownerId: string;
    projectId: string;
    name: string;
    query: string;
    view?: string;
  },
) {
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Filter name is required", {
      reason: "FILTER_NAME_REQUIRED",
    });
  }

  const [existing] = await tx
    .select({ id: savedFilters.id })
    .from(savedFilters)
    .where(
      and(
        eq(savedFilters.ownerId, input.ownerId),
        eq(savedFilters.projectId, input.projectId),
        eq(savedFilters.name, name),
      ),
    )
    .limit(1);

  if (existing) {
    throw new AppError("CONFLICT", "A saved filter with that name already exists");
  }

  const [created] = await tx
    .insert(savedFilters)
    .values({
      id: newId(),
      ownerId: input.ownerId,
      projectId: input.projectId,
      name,
      query: input.query,
      view: input.view ?? "list",
      shared: false,
    })
    .returning();

  return created;
}

export async function updateSavedFilter(
  tx: Transaction,
  input: { id: string; ownerId: string; shared?: boolean; pinned?: boolean },
) {
  const [updated] = await tx
    .update(savedFilters)
    .set({
      ...(input.shared !== undefined ? { shared: input.shared } : {}),
      ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
    })
    .where(and(eq(savedFilters.id, input.id), eq(savedFilters.ownerId, input.ownerId)))
    .returning();

  if (!updated) {
    throw new AppError("NOT_FOUND", "Saved filter not found");
  }
  return updated;
}

export async function deleteSavedFilter(tx: Transaction, input: { id: string; ownerId: string }) {
  const [deleted] = await tx
    .delete(savedFilters)
    .where(and(eq(savedFilters.id, input.id), eq(savedFilters.ownerId, input.ownerId)))
    .returning({ id: savedFilters.id });

  if (!deleted) {
    throw new AppError("NOT_FOUND", "Saved filter not found");
  }
}
