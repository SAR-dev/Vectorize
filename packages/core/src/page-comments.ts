import { comments, type Database, pages, users } from "@app/db";
import { docFromText, type JSONContent, toPlainText, validateDoc } from "@app/editor";
import { and, asc, eq, isNull } from "drizzle-orm";
import { assertCan, can } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { ensurePageWatcher, notifyPageWatchers } from "./notifications";
import { resolveSpaceContext } from "./spaces";
import type { Transaction } from "./transaction";

type ReadExecutor = Pick<Database, "select">;

type PageCommentAction = "view" | "comment" | "edit_content" | "delete_any_comment";

async function requirePageCommentAccess(
  executor: ReadExecutor,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
  action: PageCommentAction,
) {
  const [page] = await executor
    .select()
    .from(pages)
    .where(and(eq(pages.id, input.pageId), isNull(pages.deletedAt)))
    .limit(1);

  if (!page) {
    throw new AppError("NOT_FOUND", "Page not found");
  }

  const space = await resolveSpaceContext(executor, {
    spaceId: page.spaceId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!space) {
    throw new AppError("NOT_FOUND", "Space not found");
  }

  assertCan(space.access, action);
  return { page, access: space.access };
}

export async function listPageComments(
  db: Database,
  input: { pageId: string; actorId: string; instanceAdmin: boolean },
) {
  const { access } = await requirePageCommentAccess(db, input, "view");

  const rows = await db
    .select({
      id: comments.id,
      parentCommentId: comments.parentCommentId,
      authorId: comments.authorId,
      body: comments.body,
      bodyText: comments.bodyText,
      resolvedAt: comments.resolvedAt,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
      deletedAt: comments.deletedAt,
      authorName: users.name,
      authorEmail: users.email,
    })
    .from(comments)
    .leftJoin(users, eq(comments.authorId, users.id))
    .where(eq(comments.pageId, input.pageId))
    .orderBy(asc(comments.createdAt));

  return rows.map((row) => ({
    ...row,
    body: row.deletedAt ? null : row.body,
    bodyText: row.deletedAt ? "" : row.bodyText,
    edited: row.updatedAt.getTime() > row.createdAt.getTime() + 1000,
    canEdit: row.authorId === input.actorId && !row.deletedAt,
    canDelete:
      !row.deletedAt && (row.authorId === input.actorId || can(access, "delete_any_comment")),
    canResolve: can(access, "edit_content") && !row.deletedAt,
  }));
}

export async function createPageComment(
  tx: Transaction,
  input: {
    pageId: string;
    actorId: string;
    instanceAdmin: boolean;
    bodyText: string;
    body?: Record<string, unknown> | null;
    parentCommentId?: string | null;
    authorId?: string | null;
    externalSource?: string | null;
    externalId?: string | null;
    resolvedAt?: Date | null;
    createdAt?: Date;
  },
) {
  const { page } = await requirePageCommentAccess(tx, input, "comment");

  if (input.body) {
    validateDoc(input.body);
  }

  const bodyText = (input.body ? toPlainText(input.body as JSONContent) : input.bodyText).trim();

  if (!bodyText) {
    throw new AppError("BAD_REQUEST", "Comment cannot be empty", { reason: "COMMENT_EMPTY" });
  }

  if (bodyText.length > 10_000) {
    throw new AppError("BAD_REQUEST", "Comment is too long", { reason: "COMMENT_TOO_LONG" });
  }

  if (input.parentCommentId) {
    const [parent] = await tx
      .select({
        id: comments.id,
        parentCommentId: comments.parentCommentId,
        pageId: comments.pageId,
      })
      .from(comments)
      .where(eq(comments.id, input.parentCommentId))
      .limit(1);

    if (!parent || parent.pageId !== input.pageId) {
      throw new AppError("BAD_REQUEST", "Parent comment not found");
    }

    if (parent.parentCommentId) {
      throw new AppError("BAD_REQUEST", "Replies are one level deep");
    }
  }

  const [created] = await tx
    .insert(comments)
    .values({
      id: newId(),
      pageId: page.id,
      parentCommentId: input.parentCommentId ?? null,
      authorId: input.authorId ?? input.actorId,
      body: input.body ?? docFromText(bodyText),
      bodyText,
      ...(input.externalSource !== undefined ? { externalSource: input.externalSource } : {}),
      ...(input.externalId !== undefined ? { externalId: input.externalId } : {}),
      ...(input.resolvedAt !== undefined ? { resolvedAt: input.resolvedAt } : {}),
      ...(input.createdAt ? { createdAt: input.createdAt, updatedAt: input.createdAt } : {}),
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the comment");
  }

  if (!input.externalSource) {
    await ensurePageWatcher(tx, page.id, input.actorId);
    await notifyPageWatchers(tx, {
      pageId: page.id,
      actorId: input.actorId,
      type: "page_comment_added",
      payload: { commentId: created.id, excerpt: bodyText.slice(0, 160) },
    });
  }

  return created;
}

export async function setPageCommentResolved(
  tx: Transaction,
  input: {
    commentId: string;
    resolved: boolean;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const [comment] = await tx
    .select({ id: comments.id, pageId: comments.pageId, deletedAt: comments.deletedAt })
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1);

  if (!comment?.pageId || comment.deletedAt) {
    throw new AppError("NOT_FOUND", "Comment not found");
  }

  await requirePageCommentAccess(
    tx,
    { pageId: comment.pageId, actorId: input.actorId, instanceAdmin: input.instanceAdmin },
    "edit_content",
  );

  const [updated] = await tx
    .update(comments)
    .set({ resolvedAt: input.resolved ? new Date() : null, updatedAt: new Date() })
    .where(eq(comments.id, comment.id))
    .returning();

  return updated;
}

export async function getPageCommentByExternalId(db: Database, source: string, externalId: string) {
  const [comment] = await db
    .select()
    .from(comments)
    .where(and(eq(comments.externalSource, source), eq(comments.externalId, externalId)))
    .limit(1);

  return comment ?? null;
}

export async function deletePageComment(
  tx: Transaction,
  input: { commentId: string; actorId: string; instanceAdmin: boolean },
) {
  const [comment] = await tx
    .select({
      id: comments.id,
      pageId: comments.pageId,
      authorId: comments.authorId,
      deletedAt: comments.deletedAt,
    })
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1);

  if (!comment?.pageId) {
    throw new AppError("NOT_FOUND", "Comment not found");
  }

  const { access } = await requirePageCommentAccess(
    tx,
    { pageId: comment.pageId, actorId: input.actorId, instanceAdmin: input.instanceAdmin },
    "view",
  );

  if (comment.authorId !== input.actorId && !can(access, "delete_any_comment")) {
    throw new AppError("FORBIDDEN", "You cannot delete this comment");
  }

  if (!comment.deletedAt) {
    await tx
      .update(comments)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(comments.id, comment.id));
  }

  return { ok: true as const };
}
