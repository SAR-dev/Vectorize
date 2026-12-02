import { type Database, savedFilters } from "@app/db";
import { and, eq } from "drizzle-orm";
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
      and(eq(savedFilters.ownerId, input.ownerId), eq(savedFilters.projectId, input.projectId)),
    )
    .orderBy(savedFilters.name);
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

export async function deleteSavedFilter(tx: Transaction, input: { id: string; ownerId: string }) {
  const [deleted] = await tx
    .delete(savedFilters)
    .where(and(eq(savedFilters.id, input.id), eq(savedFilters.ownerId, input.ownerId)))
    .returning({ id: savedFilters.id });

  if (!deleted) {
    throw new AppError("NOT_FOUND", "Saved filter not found");
  }
}
