import { issueEvents } from "@app/db";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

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
