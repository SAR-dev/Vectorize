import { attachments, type Database } from "@app/db";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { getPage } from "./pages";
import type { Transaction } from "./transaction";

export type CreateAttachmentInput = {
  issueId?: string | null;
  pageId?: string | null;
  uploaderId: string;
  filename: string;
  mime: string;
  size: number;
  storageKey: string;
  sha256: Uint8Array;
  externalSource?: string | null;
  externalId?: string | null;
};

export async function createAttachment(tx: Transaction, input: CreateAttachmentInput) {
  const [created] = await tx
    .insert(attachments)
    .values({
      id: newId(),
      issueId: input.issueId ?? null,
      pageId: input.pageId ?? null,
      uploaderId: input.uploaderId,
      filename: input.filename,
      mime: input.mime,
      size: input.size,
      storageKey: input.storageKey,
      sha256: input.sha256,
      externalSource: input.externalSource ?? null,
      externalId: input.externalId ?? null,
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

export async function listPageAttachments(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const { access } = await getPage(db, input);
  assertCan(access.access, "view");

  return db
    .select()
    .from(attachments)
    .where(and(eq(attachments.pageId, input.pageId), isNull(attachments.deletedAt)))
    .orderBy(desc(attachments.createdAt));
}

export async function listAttachmentsForPages(db: Database, pageIds: string[]) {
  if (pageIds.length === 0) {
    return [];
  }

  return db
    .select()
    .from(attachments)
    .where(and(inArray(attachments.pageId, pageIds), isNull(attachments.deletedAt)))
    .orderBy(desc(attachments.createdAt));
}

export async function getAttachmentByExternalId(db: Database, source: string, externalId: string) {
  const [attachment] = await db
    .select()
    .from(attachments)
    .where(and(eq(attachments.externalSource, source), eq(attachments.externalId, externalId)))
    .limit(1);

  return attachment ?? null;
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
