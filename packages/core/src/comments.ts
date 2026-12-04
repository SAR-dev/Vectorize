import { comments, type Database, issues, users } from "@app/db";
import { docFromText, type JSONContent, toPlainText, validateDoc } from "@app/editor";
import { and, asc, eq, isNull } from "drizzle-orm";
import { assertCan, can } from "./authz";
import { runIssueAutomation } from "./automation";
import { syncEntityLinks } from "./entity-links";
import { AppError } from "./errors";
import { publishProjectEvent, writeIssueEvent } from "./events";
import { newId } from "./ids";
import { formatIssueKey } from "./issues";
import { ensureWatcher, isWatching, notifyIssueWatchers, removeWatcher } from "./notifications";
import { resolveProjectContext } from "./projects";
import { assertIssueVisible } from "./security";
import type { Transaction } from "./transaction";

type ReadExecutor = Pick<Database, "select">;

async function requireCommentAccess(
  executor: ReadExecutor,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
  action: "view" | "comment" | "delete_any_comment",
) {
  const [issue] = await executor
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const project = await resolveProjectContext(executor, {
    projectId: issue.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  await assertIssueVisible(executor, {
    issueId: issue.id,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
    context: project.access,
  });

  assertCan(project.access, action);
  return { issue, project };
}

export async function listComments(
  db: Database,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
) {
  const { project } = await requireCommentAccess(db, input, "view");
  const rows = await db
    .select({
      id: comments.id,
      parentCommentId: comments.parentCommentId,
      authorId: comments.authorId,
      body: comments.body,
      bodyText: comments.bodyText,
      createdAt: comments.createdAt,
      updatedAt: comments.updatedAt,
      deletedAt: comments.deletedAt,
      authorName: users.name,
      authorEmail: users.email,
    })
    .from(comments)
    .leftJoin(users, eq(comments.authorId, users.id))
    .where(eq(comments.issueId, input.issueId))
    .orderBy(asc(comments.createdAt));

  return rows.map((row) => ({
    ...row,
    body: row.deletedAt ? null : row.body,
    bodyText: row.deletedAt ? "" : row.bodyText,
    edited: row.updatedAt.getTime() > row.createdAt.getTime() + 1000,
    canEdit: row.authorId === input.actorId && !row.deletedAt,
    canDelete:
      !row.deletedAt &&
      (row.authorId === input.actorId || can(project.access, "delete_any_comment")),
  }));
}

export async function createComment(
  tx: Transaction,
  input: {
    issueId: string;
    actorId: string;
    instanceAdmin: boolean;
    bodyText: string;
    body?: Record<string, unknown> | null;
    parentCommentId?: string | null;
  },
) {
  const { issue, project } = await requireCommentAccess(tx, input, "comment");

  if (input.body) {
    validateDoc(input.body);
  }

  const bodyText = (input.body ? toPlainText(input.body) : input.bodyText).trim();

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
        issueId: comments.issueId,
      })
      .from(comments)
      .where(eq(comments.id, input.parentCommentId))
      .limit(1);

    if (!parent || parent.issueId !== input.issueId) {
      throw new AppError("BAD_REQUEST", "Parent comment not found");
    }

    if (parent.parentCommentId) {
      throw new AppError("BAD_REQUEST", "Replies are one level deep");
    }
  }

  const id = newId();
  const [created] = await tx
    .insert(comments)
    .values({
      id,
      issueId: issue.id,
      parentCommentId: input.parentCommentId ?? null,
      authorId: input.actorId,
      body: input.body ?? docFromText(bodyText),
      bodyText,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the comment");
  }

  await syncEntityLinks(tx, {
    sourceType: "comment",
    sourceId: id,
    doc: (input.body ?? docFromText(bodyText)) as JSONContent,
  });

  await ensureWatcher(tx, issue.id, input.actorId);
  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "comment_added",
    payload: { commentId: id, excerpt: bodyText.slice(0, 160) },
  });
  await notifyIssueWatchers(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "comment_added",
    payload: { commentId: id, excerpt: bodyText.slice(0, 160) },
  });
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "comment.created",
    issueId: issue.id,
    actorId: input.actorId,
  });

  await runIssueAutomation(tx, {
    projectId: issue.projectId,
    actorId: input.actorId,
    issueId: issue.id,
    trigger: "comment_added",
    issueKey: formatIssueKey(project.project.key, issue.number),
    issueTitle: issue.title,
  });

  return created;
}

export async function updateComment(
  tx: Transaction,
  input: {
    commentId: string;
    actorId: string;
    instanceAdmin: boolean;
    bodyText: string;
    body?: Record<string, unknown> | null;
  },
) {
  const [comment] = await tx
    .select()
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1);

  if (!comment || comment.deletedAt || !comment.issueId) {
    throw new AppError("NOT_FOUND", "Comment not found");
  }

  if (comment.authorId !== input.actorId) {
    throw new AppError("FORBIDDEN", "Only the author can edit this comment");
  }

  await requireCommentAccess(
    tx,
    {
      issueId: comment.issueId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "comment",
  );

  if (input.body) {
    validateDoc(input.body);
  }

  const bodyText = (input.body ? toPlainText(input.body) : input.bodyText).trim();
  if (!bodyText) {
    throw new AppError("BAD_REQUEST", "Comment cannot be empty");
  }

  const [updated] = await tx
    .update(comments)
    .set({
      body: input.body ?? docFromText(bodyText),
      bodyText,
      updatedAt: new Date(),
    })
    .where(eq(comments.id, comment.id))
    .returning();

  await syncEntityLinks(tx, {
    sourceType: "comment",
    sourceId: comment.id,
    doc: (input.body ?? docFromText(bodyText)) as JSONContent,
  });

  await writeIssueEvent(tx, {
    issueId: comment.issueId,
    actorId: input.actorId,
    type: "comment_updated",
    payload: { commentId: comment.id },
  });

  return updated;
}

export async function deleteComment(
  tx: Transaction,
  input: { commentId: string; actorId: string; instanceAdmin: boolean },
) {
  const [comment] = await tx
    .select()
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1);

  if (!comment || comment.deletedAt || !comment.issueId) {
    throw new AppError("NOT_FOUND", "Comment not found");
  }

  const { project } = await requireCommentAccess(
    tx,
    {
      issueId: comment.issueId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  const isAuthor = comment.authorId === input.actorId;
  if (!isAuthor && !can(project.access, "delete_any_comment")) {
    throw new AppError("FORBIDDEN", "You cannot delete this comment");
  }

  await tx
    .update(comments)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(eq(comments.id, comment.id));

  await writeIssueEvent(tx, {
    issueId: comment.issueId,
    actorId: input.actorId,
    type: "comment_deleted",
    payload: { commentId: comment.id },
  });
}

export async function watchIssue(
  tx: Transaction,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  await requireCommentAccess(tx, input, "view");
  await ensureWatcher(tx, input.issueId, input.actorId);
}

export async function unwatchIssue(
  tx: Transaction,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  await requireCommentAccess(tx, input, "view");
  await removeWatcher(tx, input.issueId, input.actorId);
}

export async function getWatchState(
  db: Database,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<boolean> {
  await requireCommentAccess(db, input, "view");
  return isWatching(db, input.issueId, input.actorId);
}
