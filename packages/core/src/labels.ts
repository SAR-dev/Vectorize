import { labels } from "@app/db";
import { and, eq } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

async function requireLabelAccess(
  tx: Transaction,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  const project = await resolveProjectContext(tx, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  assertCan(project.access, "manage_labels");
  return project;
}

export async function createLabel(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    name: string;
    color?: string | null;
  },
) {
  await requireLabelAccess(tx, input);
  const name = input.name.trim();

  if (!name) {
    throw new AppError("BAD_REQUEST", "Label name is required", { reason: "LABEL_NAME_REQUIRED" });
  }

  if (name.length > 40) {
    throw new AppError("BAD_REQUEST", "Label name is too long");
  }

  const [existing] = await tx
    .select({ id: labels.id })
    .from(labels)
    .where(and(eq(labels.projectId, input.projectId), eq(labels.name, name)))
    .limit(1);

  if (existing) {
    throw new AppError("CONFLICT", "That label already exists", { reason: "LABEL_NAME_TAKEN" });
  }

  const [created] = await tx
    .insert(labels)
    .values({
      id: newId(),
      projectId: input.projectId,
      name,
      color: input.color ?? null,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the label");
  }

  return created;
}

export async function updateLabel(
  tx: Transaction,
  input: {
    labelId: string;
    actorId: string;
    instanceAdmin: boolean;
    name?: string;
    color?: string | null;
  },
) {
  const [label] = await tx.select().from(labels).where(eq(labels.id, input.labelId)).limit(1);

  if (!label) {
    throw new AppError("NOT_FOUND", "Label not found");
  }

  await requireLabelAccess(tx, {
    projectId: label.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) {
      throw new AppError("BAD_REQUEST", "Label name is required", {
        reason: "LABEL_NAME_REQUIRED",
      });
    }

    const [duplicate] = await tx
      .select({ id: labels.id })
      .from(labels)
      .where(and(eq(labels.projectId, label.projectId), eq(labels.name, name)))
      .limit(1);

    if (duplicate && duplicate.id !== label.id) {
      throw new AppError("CONFLICT", "That label already exists", {
        reason: "LABEL_NAME_TAKEN",
      });
    }
  }

  const [updated] = await tx
    .update(labels)
    .set({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    })
    .where(eq(labels.id, label.id))
    .returning();

  if (!updated) {
    throw new AppError("INTERNAL", "Could not update the label");
  }

  return updated;
}

export async function deleteLabel(
  tx: Transaction,
  input: { labelId: string; actorId: string; instanceAdmin: boolean },
) {
  const [label] = await tx.select().from(labels).where(eq(labels.id, input.labelId)).limit(1);

  if (!label) {
    throw new AppError("NOT_FOUND", "Label not found");
  }

  await requireLabelAccess(tx, {
    projectId: label.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  await tx.delete(labels).where(eq(labels.id, label.id));
}
