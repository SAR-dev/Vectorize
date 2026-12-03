import {
  type Database,
  type ImportItem,
  type ImportRun,
  importItems,
  importRuns,
  importSecrets,
} from "@app/db";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { newId } from "./ids";
import { decryptImportSecret, encryptImportSecret } from "./import-secrets";
import type { Transaction } from "./transaction";

export type ImportSource = "confluence_cloud" | "jira_cloud";
export type ImportStatus = "queued" | "running" | "succeeded" | "failed" | "cancelled";
export type ImportOutcome = "created" | "updated" | "skipped" | "failed" | "warning";

export type ImportProgressEvent = {
  type: "import";
  runId: string;
  status: ImportStatus;
  phase: string;
  kind?: string;
  processed: number;
  total: number;
  errors: number;
};

export async function publishImportEvent(
  tx: Transaction,
  event: ImportProgressEvent,
): Promise<void> {
  await tx.execute(sql`select pg_notify('vectorize_events', ${JSON.stringify(event)})`);
}

export async function createImportRun(
  tx: Transaction,
  input: {
    source: ImportSource;
    dryRun: boolean;
    config?: Record<string, unknown>;
    startedBy: string | null;
  },
): Promise<ImportRun> {
  const [run] = await tx
    .insert(importRuns)
    .values({
      id: newId(),
      source: input.source,
      status: "queued",
      dryRun: input.dryRun,
      config: input.config ?? {},
      startedBy: input.startedBy,
    })
    .returning();

  if (!run) {
    throw new Error("Could not create the import run");
  }

  return run;
}

export async function updateImportRun(
  tx: Transaction,
  input: {
    runId: string;
    status?: ImportStatus;
    config?: Record<string, unknown>;
    stats?: Record<string, unknown>;
    startedAt?: Date | null;
    finishedAt?: Date | null;
  },
): Promise<ImportRun | null> {
  const [run] = await tx
    .update(importRuns)
    .set({
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.config !== undefined ? { config: input.config } : {}),
      ...(input.stats !== undefined ? { stats: input.stats } : {}),
      ...(input.startedAt !== undefined ? { startedAt: input.startedAt } : {}),
      ...(input.finishedAt !== undefined ? { finishedAt: input.finishedAt } : {}),
    })
    .where(eq(importRuns.id, input.runId))
    .returning();

  return run ?? null;
}

export async function getImportRun(db: Database, runId: string): Promise<ImportRun | null> {
  const [run] = await db.select().from(importRuns).where(eq(importRuns.id, runId)).limit(1);
  return run ?? null;
}

export async function listImportRuns(db: Database, limit = 25): Promise<ImportRun[]> {
  return db
    .select()
    .from(importRuns)
    .orderBy(desc(importRuns.createdAt))
    .limit(Math.min(Math.max(limit, 1), 100));
}

export async function recordImportItem(
  tx: Transaction,
  input: {
    runId: string;
    kind: string;
    externalId: string;
    internalId?: string | null;
    outcome: ImportOutcome;
    message?: string | null;
  },
): Promise<ImportItem> {
  const [item] = await tx
    .insert(importItems)
    .values({
      id: newId(),
      runId: input.runId,
      kind: input.kind,
      externalId: input.externalId,
      internalId: input.internalId ?? null,
      outcome: input.outcome,
      message: input.message ?? null,
    })
    .onConflictDoUpdate({
      target: [importItems.runId, importItems.kind, importItems.externalId],
      set: {
        internalId: input.internalId ?? null,
        outcome: input.outcome,
        message: input.message ?? null,
      },
    })
    .returning();

  if (!item) {
    throw new Error("Could not record the import item");
  }

  return item;
}

export async function listImportItems(
  db: Database,
  input: { runId: string; outcome?: ImportOutcome; limit?: number },
): Promise<ImportItem[]> {
  const conditions = [eq(importItems.runId, input.runId)];
  if (input.outcome) {
    conditions.push(eq(importItems.outcome, input.outcome));
  }

  return db
    .select()
    .from(importItems)
    .where(and(...conditions))
    .orderBy(asc(importItems.kind), asc(importItems.externalId))
    .limit(Math.min(Math.max(input.limit ?? 1_000, 1), 10_000));
}

export async function saveImportSecret(
  tx: Transaction,
  input: { runId: string; plaintext: string; appSecret: string },
): Promise<void> {
  const ciphertext = encryptImportSecret(input.plaintext, input.appSecret);

  await tx
    .insert(importSecrets)
    .values({
      runId: input.runId,
      ciphertext,
    })
    .onConflictDoUpdate({
      target: importSecrets.runId,
      set: { ciphertext, createdAt: new Date() },
    });
}

export async function readImportSecret(
  db: Database,
  input: { runId: string; appSecret: string },
): Promise<string | null> {
  const [row] = await db
    .select({ ciphertext: importSecrets.ciphertext })
    .from(importSecrets)
    .where(eq(importSecrets.runId, input.runId))
    .limit(1);

  return row ? decryptImportSecret(row.ciphertext, input.appSecret) : null;
}

export async function deleteImportSecret(tx: Transaction, runId: string): Promise<void> {
  await tx.delete(importSecrets).where(eq(importSecrets.runId, runId));
}

export async function cancelImportRun(tx: Transaction, runId: string): Promise<ImportRun | null> {
  const [run] = await tx
    .update(importRuns)
    .set({ status: "cancelled", finishedAt: new Date() })
    .where(and(eq(importRuns.id, runId), inArray(importRuns.status, ["queued", "running"])))
    .returning();

  return run ?? null;
}
