import { issueEvents } from "@app/db";
import { sql } from "drizzle-orm";
import { newId } from "./ids";
import type { Transaction } from "./transaction";
import { enqueueWebhookDeliveries } from "./webhooks";

export type IssueEventInput = {
  issueId: string;
  actorId?: string | null;
  type: string;
  payload: Record<string, unknown>;
};

/**
 * Activity is part of the same transaction as the mutation that caused it. Callers never write an
 * issue update without its event.
 */
export async function writeIssueEvent(tx: Transaction, input: IssueEventInput): Promise<void> {
  await tx.insert(issueEvents).values({
    id: newId(),
    issueId: input.issueId,
    actorId: input.actorId ?? null,
    type: input.type,
    payload: input.payload,
  });
}

export type ProjectEvent = {
  projectId: string;
  type: string;
  issueId?: string;
  actorId?: string | null;
};

/**
 * pg_notify is transactional: listeners only see the event after the mutation commits, so a
 * rolled-back write never invalidates another client.
 */
export async function publishProjectEvent(tx: Transaction, event: ProjectEvent): Promise<void> {
  await tx.execute(sql`select pg_notify('vectorize_events', ${JSON.stringify(event)})`);
  await enqueueWebhookDeliveries(tx, {
    projectId: event.projectId,
    eventType: event.type,
    payload: {
      projectId: event.projectId,
      issueId: event.issueId ?? null,
      actorId: event.actorId ?? null,
    },
  });
}
