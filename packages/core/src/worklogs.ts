import { type Database, issues, users, worklogs } from "@app/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import { assertCan, can } from "./authz";
import { AppError } from "./errors";
import { publishProjectEvent, writeIssueEvent } from "./events";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import { assertIssueVisible } from "./security";
import type { Transaction } from "./transaction";

type ReadExecutor = Pick<Database, "select">;

const MIN_SECONDS = 60;
const MAX_SECONDS = 86_400;
const MAX_COMMENT = 2_000;

async function requireWorklogAccess(
  executor: ReadExecutor,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
  action: "view" | "log_time",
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

function normalizeSeconds(value: number): number {
  if (!Number.isInteger(value) || value < MIN_SECONDS || value > MAX_SECONDS) {
    throw new AppError("BAD_REQUEST", "Time spent must be between 1 minute and 24 hours", {
      reason: "TIME_INVALID",
    });
  }
  return value;
}

function normalizeComment(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const comment = value.trim();
  if (!comment) {
    return null;
  }
  if (comment.length > MAX_COMMENT) {
    throw new AppError("BAD_REQUEST", "Worklog comment is too long", {
      reason: "COMMENT_TOO_LONG",
    });
  }
  return comment;
}

function normalizeStartedAt(value: Date | string | undefined): Date {
  const date = value === undefined ? new Date() : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError("BAD_REQUEST", "Invalid worklog date", { reason: "DATE_INVALID" });
  }
  return date;
}

async function loadWorklog(tx: Transaction, worklogId: string) {
  const [worklog] = await tx.select().from(worklogs).where(eq(worklogs.id, worklogId)).limit(1);
  if (!worklog) {
    throw new AppError("NOT_FOUND", "Worklog not found");
  }

  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, worklog.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Worklog not found");
  }

  return { worklog, issue };
}

export type WorklogRow = {
  id: string;
  issueId: string;
  author: { id: string; name: string | null; email: string };
  startedAt: Date;
  timeSpentSeconds: number;
  comment: string | null;
  createdAt: Date;
  updatedAt: Date;
  canEdit: boolean;
  canDelete: boolean;
};

export async function listWorklogs(
  db: Database,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<{ items: WorklogRow[]; totalSeconds: number }> {
  const { project } = await requireWorklogAccess(db, input, "view");

  const rows = await db
    .select({
      worklog: worklogs,
      authorName: users.name,
      authorEmail: users.email,
    })
    .from(worklogs)
    .leftJoin(users, eq(worklogs.authorId, users.id))
    .where(eq(worklogs.issueId, input.issueId))
    .orderBy(desc(worklogs.startedAt), desc(worklogs.createdAt));

  const canDeleteAny = can(project.access, "delete_any_worklog");
  const items = rows.map(({ worklog, authorName, authorEmail }) => {
    const isAuthor = worklog.authorId === input.actorId;
    const canModify = isAuthor || canDeleteAny;
    return {
      id: worklog.id,
      issueId: worklog.issueId,
      author: {
        id: worklog.authorId,
        name: authorName,
        email: authorEmail ?? "",
      },
      startedAt: worklog.startedAt,
      timeSpentSeconds: worklog.timeSpentSeconds,
      comment: worklog.comment,
      createdAt: worklog.createdAt,
      updatedAt: worklog.updatedAt,
      canEdit: canModify,
      canDelete: canModify,
    };
  });

  return {
    items,
    totalSeconds: items.reduce((total, item) => total + item.timeSpentSeconds, 0),
  };
}

export async function createWorklog(
  tx: Transaction,
  input: {
    issueId: string;
    actorId: string;
    instanceAdmin: boolean;
    startedAt?: Date | string;
    timeSpentSeconds: number;
    comment?: string | null;
  },
): Promise<WorklogRow> {
  const { issue } = await requireWorklogAccess(tx, input, "log_time");
  const seconds = normalizeSeconds(input.timeSpentSeconds);
  const comment = normalizeComment(input.comment);
  const startedAt = normalizeStartedAt(input.startedAt);

  const [worklog] = await tx
    .insert(worklogs)
    .values({
      id: newId(),
      issueId: input.issueId,
      authorId: input.actorId,
      startedAt,
      timeSpentSeconds: seconds,
      comment,
    })
    .returning();

  if (!worklog) {
    throw new AppError("INTERNAL", "Could not create the worklog");
  }

  const [author] = await tx
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, input.actorId))
    .limit(1);

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "worklog_added",
    payload: {
      worklogId: worklog.id,
      timeSpentSeconds: seconds,
      startedAt: startedAt.toISOString(),
    },
  });
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.updated",
    issueId: issue.id,
    actorId: input.actorId,
  });

  return {
    id: worklog.id,
    issueId: worklog.issueId,
    author: {
      id: input.actorId,
      name: author?.name ?? null,
      email: author?.email ?? "",
    },
    startedAt: worklog.startedAt,
    timeSpentSeconds: worklog.timeSpentSeconds,
    comment: worklog.comment,
    createdAt: worklog.createdAt,
    updatedAt: worklog.updatedAt,
    canEdit: true,
    canDelete: true,
  };
}

export async function updateWorklog(
  tx: Transaction,
  input: {
    worklogId: string;
    actorId: string;
    instanceAdmin: boolean;
    startedAt?: Date | string;
    timeSpentSeconds?: number;
    comment?: string | null;
  },
): Promise<void> {
  const { worklog, issue } = await loadWorklog(tx, input.worklogId);
  const { project } = await requireWorklogAccess(tx, { ...input, issueId: issue.id }, "view");
  const isAuthor = worklog.authorId === input.actorId;
  if (!isAuthor && !can(project.access, "delete_any_worklog")) {
    throw new AppError("FORBIDDEN", "You cannot edit this worklog");
  }

  await tx
    .update(worklogs)
    .set({
      startedAt:
        input.startedAt === undefined ? worklog.startedAt : normalizeStartedAt(input.startedAt),
      timeSpentSeconds:
        input.timeSpentSeconds === undefined
          ? worklog.timeSpentSeconds
          : normalizeSeconds(input.timeSpentSeconds),
      comment: input.comment === undefined ? worklog.comment : normalizeComment(input.comment),
      updatedAt: new Date(),
    })
    .where(eq(worklogs.id, worklog.id));

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "worklog_updated",
    payload: { worklogId: worklog.id },
  });
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.updated",
    issueId: issue.id,
    actorId: input.actorId,
  });
}

export async function deleteWorklog(
  tx: Transaction,
  input: { worklogId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  const { worklog, issue } = await loadWorklog(tx, input.worklogId);
  const { project } = await requireWorklogAccess(tx, { ...input, issueId: issue.id }, "view");
  const isAuthor = worklog.authorId === input.actorId;
  if (!isAuthor && !can(project.access, "delete_any_worklog")) {
    throw new AppError("FORBIDDEN", "You cannot delete this worklog");
  }

  await tx.delete(worklogs).where(eq(worklogs.id, worklog.id));

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "worklog_deleted",
    payload: { worklogId: worklog.id, timeSpentSeconds: worklog.timeSpentSeconds },
  });
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.updated",
    issueId: issue.id,
    actorId: input.actorId,
  });
}
