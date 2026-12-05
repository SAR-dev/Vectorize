import { auditEvents, type Database } from "@app/db";
import { and, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

export type AuditInput = {
  actorId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
};

export async function writeAuditEvent(tx: Transaction, input: AuditInput): Promise<void> {
  await tx.insert(auditEvents).values({
    id: newId(),
    actorId: input.actorId ?? null,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId ?? null,
    metadata: input.metadata ?? {},
  });
}

export async function listAuditEvents(
  db: Pick<Database, "select">,
  input: {
    limit?: number;
    action?: string;
    resourceType?: string;
    actorId?: string;
    since?: Date;
    until?: Date;
  } = {},
) {
  const conditions: SQL[] = [];
  if (input.action) conditions.push(eq(auditEvents.action, input.action));
  if (input.resourceType) conditions.push(eq(auditEvents.resourceType, input.resourceType));
  if (input.actorId) conditions.push(eq(auditEvents.actorId, input.actorId));
  if (input.since) conditions.push(gte(auditEvents.createdAt, input.since));
  if (input.until) conditions.push(lte(auditEvents.createdAt, input.until));

  return db
    .select()
    .from(auditEvents)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(auditEvents.createdAt))
    .limit(Math.min(Math.max(input.limit ?? 50, 1), 200));
}

export async function purgeAuditEvents(db: Database, before: Date): Promise<number> {
  const rows = await db
    .delete(auditEvents)
    .where(lte(auditEvents.createdAt, before))
    .returning({ id: auditEvents.id });
  return rows.length;
}
