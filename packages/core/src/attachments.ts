import { attachments, type Database } from "@app/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import { AppError } from "./errors";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

export type CreateAttachmentInput = {
  issueId: string;
  uploaderId: string;
  filename: string;
  mime: string;
  size: number;
  storageKey: string;
  sha256: Uint8Array;
};

export async function createAttachment(tx: Transaction, input: CreateAttachmentInput) {
  const [created] = await tx
    .insert(attachments)
    .values({
      id: newId(),
      issueId: input.issueId,
      uploaderId: input.uploaderId,
      filename: input.filename,
      mime: input.mime,
      size: input.size,
      storageKey: input.storageKey,
      sha256: input.sha256,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the attachment");
  }

  return created;
}

export async function listAttachments(db: Database, issueId: string) {
  return db
    .select()
    .from(attachments)
    .where(and(eq(attachments.issueId, issueId), isNull(attachments.deletedAt)))
    .orderBy(desc(attachments.createdAt));
}

export async function getAttachment(db: Database, attachmentId: string) {
  const [attachment] = await db
    .select()
    .from(attachments)
    .where(and(eq(attachments.id, attachmentId), isNull(attachments.deletedAt)))
    .limit(1);

  return attachment ?? null;
}

export async function softDeleteAttachment(tx: Transaction, attachmentId: string): Promise<void> {
  await tx
    .update(attachments)
    .set({ deletedAt: new Date() })
    .where(eq(attachments.id, attachmentId));
}
