import {
  type Database,
  issues,
  memberships,
  projects,
  type StatusCategory,
  statuses,
  type TransitionRules,
  transitions,
} from "@app/db";
import { and, desc, eq, isNull, ne, or, sql } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { publishProjectEvent, writeIssueEvent } from "./events";
import { newId } from "./ids";
import { notifyIssueWatchers } from "./notifications";
import type { Transaction } from "./transaction";

export type WorkflowTemplateId = "simple" | "dev" | "bug_triage";

export type WorkflowStatusDefinition = {
  name: string;
  category: StatusCategory;
};

export type WorkflowTransitionDefinition = {
  from: string | null;
  to: string;
  rules?: TransitionRules;
};

export type WorkflowTemplate = {
  id: WorkflowTemplateId;
  name: string;
  description: string;
  statuses: WorkflowStatusDefinition[];
  transitions: WorkflowTransitionDefinition[];
};

export const WORKFLOW_TEMPLATES: Record<WorkflowTemplateId, WorkflowTemplate> = {
  simple: {
    id: "simple",
    name: "Simple",
    description: "To Do, In Progress, Done. Any status can move to any other.",
    statuses: [
      { name: "To Do", category: "todo" },
      { name: "In Progress", category: "in_progress" },
      { name: "Done", category: "done" },
    ],
    transitions: [
      { from: null, to: "To Do" },
      { from: null, to: "In Progress" },
      { from: null, to: "Done" },
    ],
  },
  dev: {
    id: "dev",
    name: "Dev",
    description: "Backlog through review, with an explicit flow.",
    statuses: [
      { name: "Backlog", category: "todo" },
      { name: "To Do", category: "todo" },
      { name: "In Progress", category: "in_progress" },
      { name: "In Review", category: "in_progress" },
      { name: "Done", category: "done" },
    ],
    transitions: [
      { from: "Backlog", to: "To Do" },
      { from: "To Do", to: "In Progress" },
      { from: "In Progress", to: "In Review" },
      { from: "In Progress", to: "To Do" },
      { from: "In Review", to: "Done" },
      { from: "In Review", to: "In Progress" },
      { from: "Done", to: "To Do" },
      { from: null, to: "Backlog" },
    ],
  },
  bug_triage: {
    id: "bug_triage",
    name: "Bug triage",
    description: "New, Confirmed, Fixing, Verifying, Closed, with a Won't fix exit.",
    statuses: [
      { name: "New", category: "todo" },
      { name: "Confirmed", category: "todo" },
      { name: "Fixing", category: "in_progress" },
      { name: "Verifying", category: "in_progress" },
      { name: "Closed", category: "done" },
      { name: "Won't fix", category: "done" },
    ],
    transitions: [
      { from: "New", to: "Confirmed" },
      { from: "Confirmed", to: "Fixing" },
      { from: "Fixing", to: "Verifying" },
      { from: "Verifying", to: "Closed" },
      { from: null, to: "Won't fix" },
    ],
  },
};

export const WORKFLOW_TEMPLATE_LIST = Object.values(WORKFLOW_TEMPLATES).map((template) => ({
  id: template.id,
  name: template.name,
  description: template.description,
}));

export function isWorkflowTemplateId(value: string): value is WorkflowTemplateId {
  return value === "simple" || value === "dev" || value === "bug_triage";
}

export function initialStatusName(template: WorkflowTemplate): string {
  const initial = template.statuses[0];
  if (!initial) {
    throw new AppError("INTERNAL", `Workflow template ${template.id} has no statuses`);
  }

  return initial.name;
}

/**
 * Enforce the workflow invariants from Part II §6.3. Templates are code, so this also acts as a
 * guard against a future edit introducing an invalid default.
 */
export function assertValidWorkflowTemplate(template: WorkflowTemplate): void {
  if (template.statuses.length === 0) {
    throw new AppError("INTERNAL", `Workflow template ${template.id} has no statuses`);
  }

  const names = new Set<string>();
  const categories = new Set<StatusCategory>();

  for (const status of template.statuses) {
    if (names.has(status.name)) {
      throw new AppError("INTERNAL", `Duplicate status ${status.name} in ${template.id}`);
    }

    names.add(status.name);
    categories.add(status.category);
  }

  for (const category of ["todo", "in_progress", "done"] as const) {
    if (!categories.has(category)) {
      throw new AppError("INTERNAL", `Workflow ${template.id} is missing the ${category} category`);
    }
  }

  const pairs = new Set<string>();

  for (const transition of template.transitions) {
    if (!names.has(transition.to)) {
      throw new AppError(
        "INTERNAL",
        `Workflow ${template.id} transition targets unknown status ${transition.to}`,
      );
    }

    if (transition.from !== null && !names.has(transition.from)) {
      throw new AppError(
        "INTERNAL",
        `Workflow ${template.id} transition starts at unknown status ${transition.from}`,
      );
    }

    if (transition.from === transition.to) {
      throw new AppError("INTERNAL", `Workflow ${template.id} has a self transition`);
    }

    const key = `${transition.from ?? "*"}->${transition.to}`;
    if (pairs.has(key)) {
      throw new AppError("INTERNAL", `Workflow ${template.id} has a duplicate transition ${key}`);
    }

    pairs.add(key);
  }
}

type TransitionRow = {
  fromStatusId: string | null;
  toStatusId: string;
  rules: TransitionRules;
};

export type TransitionChoice = {
  transition: TransitionRow;
  isAny: boolean;
};

/**
 * Choose the exact transition first, then the "any" transition. Moving to the current status is
 * never a valid transition, even when an "any" row exists.
 */
export function chooseTransition(
  rows: TransitionRow[],
  fromStatusId: string,
  toStatusId: string,
): TransitionChoice | null {
  if (fromStatusId === toStatusId) {
    return null;
  }

  const exact = rows.find(
    (row) => row.fromStatusId === fromStatusId && row.toStatusId === toStatusId,
  );

  if (exact) {
    return { transition: exact, isAny: false };
  }

  const any = rows.find((row) => row.fromStatusId === null && row.toStatusId === toStatusId);
  return any ? { transition: any, isAny: true } : null;
}

export function resolvedAtForMove(input: {
  fromCategory: StatusCategory;
  toCategory: StatusCategory;
  currentResolvedAt: Date | null;
  now: Date;
}): Date | null {
  if (input.toCategory !== "done") {
    return null;
  }

  if (input.fromCategory === "done") {
    return input.currentResolvedAt ?? input.now;
  }

  return input.now;
}

export type TransitionIssueInput = {
  issueId: string;
  toStatusId: string;
  actorId: string | null;
  hasComment?: boolean;
  now?: Date;
};

export type TransitionIssueResult = {
  statusId: string;
  resolvedAt: Date | null;
  version: number;
};

/**
 * Apply a status change with transition validation and resolved_at bookkeeping. The issue update,
 * activity event, and notification rows (added in Sprint 4) share this transaction.
 */
export async function transitionIssue(
  tx: Transaction,
  input: TransitionIssueInput,
): Promise<TransitionIssueResult> {
  const now = input.now ?? new Date();
  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  if (issue.statusId === input.toStatusId) {
    throw new AppError("BAD_REQUEST", "That is already the issue status", {
      reason: "NO_TRANSITION",
    });
  }

  const [toStatus] = await tx
    .select()
    .from(statuses)
    .where(and(eq(statuses.id, input.toStatusId), eq(statuses.projectId, issue.projectId)))
    .limit(1);

  if (!toStatus) {
    throw new AppError("NOT_FOUND", "Status not found");
  }

  const fromStatuses = await tx
    .select()
    .from(statuses)
    .where(eq(statuses.id, issue.statusId))
    .limit(1);
  const fromStatus = fromStatuses[0];

  if (!fromStatus) {
    throw new AppError("INTERNAL", "Issue points at a missing status");
  }

  const transitionRows = await tx
    .select({
      fromStatusId: transitions.fromStatusId,
      toStatusId: transitions.toStatusId,
      rules: transitions.rules,
    })
    .from(transitions)
    .where(
      and(
        eq(transitions.projectId, issue.projectId),
        eq(transitions.toStatusId, input.toStatusId),
        or(isNull(transitions.fromStatusId), eq(transitions.fromStatusId, issue.statusId)),
      ),
    );

  const choice = chooseTransition(transitionRows, issue.statusId, input.toStatusId);

  if (!choice) {
    throw new AppError("BAD_REQUEST", "There is no transition to that status", {
      reason: "NO_TRANSITION",
    });
  }

  if (choice.transition.rules.requireAssignee && !issue.assigneeId) {
    throw new AppError("BAD_REQUEST", "Assign the issue before moving it", {
      reason: "REQUIRE_ASSIGNEE",
    });
  }

  if (choice.transition.rules.requireComment && !input.hasComment) {
    throw new AppError("BAD_REQUEST", "Add a comment before moving the issue", {
      reason: "REQUIRE_COMMENT",
    });
  }

  const resolvedAt = resolvedAtForMove({
    fromCategory: fromStatus.category,
    toCategory: toStatus.category,
    currentResolvedAt: issue.resolvedAt,
    now,
  });

  const [updated] = await tx
    .update(issues)
    .set({
      statusId: input.toStatusId,
      resolvedAt,
      updatedAt: now,
      version: sql`${issues.version} + 1`,
    })
    .where(and(eq(issues.id, issue.id), eq(issues.version, issue.version)))
    .returning({
      statusId: issues.statusId,
      resolvedAt: issues.resolvedAt,
      version: issues.version,
      projectId: issues.projectId,
      number: issues.number,
      title: issues.title,
    });

  if (!updated) {
    throw new AppError("CONFLICT", "The issue changed while you were editing it");
  }

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "status_changed",
    payload: {
      fromStatusId: issue.statusId,
      fromStatusName: fromStatus.name,
      toStatusId: input.toStatusId,
      toStatusName: toStatus.name,
      viaAnyTransition: choice.isAny,
    },
  });
  if (input.actorId) {
    await notifyIssueWatchers(tx, {
      issueId: issue.id,
      actorId: input.actorId,
      type: "issue_status_changed",
      payload: {
        fromStatus: fromStatus.name,
        toStatus: toStatus.name,
      },
    });
  }

  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.updated",
    issueId: issue.id,
    actorId: input.actorId,
  });

  return {
    statusId: updated.statusId,
    resolvedAt: updated.resolvedAt,
    version: updated.version,
  };
}

type WorkflowExecutor = Pick<Transaction, "select" | "update" | "insert" | "delete">;

async function requireWorkflowAccess(
  tx: WorkflowExecutor,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  const [project] = await tx
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  const [membership] = await tx
    .select({ role: memberships.role })
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, input.actorId),
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, project.id),
      ),
    )
    .limit(1);

  assertCan(
    {
      kind: "project",
      exists: true,
      archived: project.archivedAt !== null,
      defaultRole: project.defaultRole,
      membershipRole: membership?.role ?? null,
      instanceAdmin: input.instanceAdmin,
    },
    "manage_workflow",
  );

  return project;
}

export type AllowedTransition = {
  id: string;
  name: string;
  category: StatusCategory;
  color: string | null;
};

/**
 * The statuses an issue in `fromStatusId` may move to: targets of exact transitions from that
 * status plus targets of "any" (null from) transitions, in status position order. The current
 * status is never included.
 */
export async function listAllowedTransitions(
  db: Database,
  input: { projectId: string; fromStatusId: string },
): Promise<AllowedTransition[]> {
  const rows = await db
    .select({
      id: statuses.id,
      name: statuses.name,
      category: statuses.category,
      color: statuses.color,
    })
    .from(transitions)
    .innerJoin(statuses, eq(transitions.toStatusId, statuses.id))
    .where(
      and(
        eq(transitions.projectId, input.projectId),
        ne(transitions.toStatusId, input.fromStatusId),
        or(isNull(transitions.fromStatusId), eq(transitions.fromStatusId, input.fromStatusId)),
      ),
    )
    .orderBy(statuses.position);

  const seen = new Set<string>();
  const out: AllowedTransition[] = [];

  for (const row of rows) {
    if (seen.has(row.id)) {
      continue;
    }
    seen.add(row.id);
    out.push({ id: row.id, name: row.name, category: row.category, color: row.color });
  }

  return out;
}

export async function listWorkflow(db: Database, projectId: string) {
  const statusRows = await db
    .select()
    .from(statuses)
    .where(eq(statuses.projectId, projectId))
    .orderBy(statuses.position);
  const transitionRows = await db
    .select()
    .from(transitions)
    .where(eq(transitions.projectId, projectId));

  return { statuses: statusRows, transitions: transitionRows };
}

export async function createStatus(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
    name: string;
    category: StatusCategory;
    color?: string | null;
  },
) {
  await requireWorkflowAccess(tx, input);
  const name = input.name.trim();

  if (!name) {
    throw new AppError("BAD_REQUEST", "Status name is required", {
      reason: "STATUS_NAME_REQUIRED",
    });
  }

  const [duplicate] = await tx
    .select({ id: statuses.id })
    .from(statuses)
    .where(and(eq(statuses.projectId, input.projectId), eq(statuses.name, name)))
    .limit(1);

  if (duplicate) {
    throw new AppError("CONFLICT", "That status already exists", { reason: "STATUS_NAME_TAKEN" });
  }

  const [last] = await tx
    .select({ position: statuses.position })
    .from(statuses)
    .where(eq(statuses.projectId, input.projectId))
    .orderBy(desc(statuses.position))
    .limit(1);

  const [created] = await tx
    .insert(statuses)
    .values({
      id: newId(),
      projectId: input.projectId,
      name,
      category: input.category,
      color: input.color ?? null,
      position: (last?.position ?? -1) + 1,
      isInitial: false,
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the status");
  }

  return created;
}

export async function updateStatus(
  tx: Transaction,
  input: {
    statusId: string;
    actorId: string;
    instanceAdmin: boolean;
    name?: string;
    category?: StatusCategory;
    color?: string | null;
    wipLimit?: number | null;
    boardHidden?: boolean;
  },
) {
  const [status] = await tx.select().from(statuses).where(eq(statuses.id, input.statusId)).limit(1);

  if (!status) {
    throw new AppError("NOT_FOUND", "Status not found");
  }

  await requireWorkflowAccess(tx, {
    projectId: status.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (input.category && input.category !== status.category) {
    const sameCategory = await tx
      .select({ id: statuses.id })
      .from(statuses)
      .where(
        and(
          eq(statuses.projectId, status.projectId),
          eq(statuses.category, status.category),
          ne(statuses.id, status.id),
        ),
      )
      .limit(1);

    if (sameCategory.length === 0) {
      throw new AppError("BAD_REQUEST", "Keep at least one status in each category", {
        reason: "CATEGORY_REQUIRED",
      });
    }
  }

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) {
      throw new AppError("BAD_REQUEST", "Status name is required", {
        reason: "STATUS_NAME_REQUIRED",
      });
    }

    const [duplicate] = await tx
      .select({ id: statuses.id })
      .from(statuses)
      .where(
        and(
          eq(statuses.projectId, status.projectId),
          eq(statuses.name, name),
          ne(statuses.id, status.id),
        ),
      )
      .limit(1);

    if (duplicate) {
      throw new AppError("CONFLICT", "That status already exists", {
        reason: "STATUS_NAME_TAKEN",
      });
    }
  }

  const [updated] = await tx
    .update(statuses)
    .set({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.wipLimit !== undefined ? { wipLimit: input.wipLimit } : {}),
      ...(input.boardHidden !== undefined ? { boardHidden: input.boardHidden } : {}),
    })
    .where(eq(statuses.id, status.id))
    .returning();

  return updated;
}

export async function deleteStatus(
  tx: Transaction,
  input: {
    statusId: string;
    replacementStatusId: string;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  const [status] = await tx.select().from(statuses).where(eq(statuses.id, input.statusId)).limit(1);

  if (!status) {
    throw new AppError("NOT_FOUND", "Status not found");
  }

  if (input.statusId === input.replacementStatusId) {
    throw new AppError("BAD_REQUEST", "Choose a different replacement status");
  }

  await requireWorkflowAccess(tx, {
    projectId: status.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  const [replacement] = await tx
    .select()
    .from(statuses)
    .where(
      and(eq(statuses.id, input.replacementStatusId), eq(statuses.projectId, status.projectId)),
    )
    .limit(1);

  if (!replacement) {
    throw new AppError("BAD_REQUEST", "Replacement status not found");
  }

  const [sameCategory] = await tx
    .select({ id: statuses.id })
    .from(statuses)
    .where(
      and(
        eq(statuses.projectId, status.projectId),
        eq(statuses.category, status.category),
        ne(statuses.id, status.id),
      ),
    )
    .limit(1);

  if (!sameCategory) {
    throw new AppError("BAD_REQUEST", "Keep at least one status in each category", {
      reason: "CATEGORY_REQUIRED",
    });
  }

  const now = new Date();
  const movedIssues = await tx
    .update(issues)
    .set({
      statusId: replacement.id,
      resolvedAt:
        replacement.category === "done"
          ? sql`coalesce(${issues.resolvedAt}, ${now.toISOString()}::timestamptz)`
          : null,
      updatedAt: now,
      version: sql`${issues.version} + 1`,
    })
    .where(eq(issues.statusId, status.id))
    .returning({ id: issues.id });

  for (const moved of movedIssues) {
    await writeIssueEvent(tx, {
      issueId: moved.id,
      actorId: input.actorId,
      type: "status_changed",
      payload: {
        fromStatusId: status.id,
        fromStatusName: status.name,
        toStatusId: replacement.id,
        toStatusName: replacement.name,
        reason: "status_deleted",
      },
    });
  }

  await tx
    .delete(transitions)
    .where(
      and(
        eq(transitions.projectId, status.projectId),
        or(eq(transitions.fromStatusId, status.id), eq(transitions.toStatusId, status.id)),
      ),
    );

  await tx.delete(statuses).where(eq(statuses.id, status.id));

  if (status.isInitial) {
    await tx.update(statuses).set({ isInitial: true }).where(eq(statuses.id, replacement.id));
  }

  return { replacementStatusId: replacement.id };
}

export async function setInitialStatus(
  tx: Transaction,
  input: { statusId: string; actorId: string; instanceAdmin: boolean },
) {
  const [status] = await tx.select().from(statuses).where(eq(statuses.id, input.statusId)).limit(1);

  if (!status) {
    throw new AppError("NOT_FOUND", "Status not found");
  }

  await requireWorkflowAccess(tx, {
    projectId: status.projectId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  await tx
    .update(statuses)
    .set({ isInitial: false })
    .where(eq(statuses.projectId, status.projectId));
  await tx.update(statuses).set({ isInitial: true }).where(eq(statuses.id, status.id));

  return { statusId: status.id };
}

export async function setTransition(
  tx: Transaction,
  input: {
    projectId: string;
    fromStatusId: string | null;
    toStatusId: string;
    enabled: boolean;
    rules?: TransitionRules;
    actorId: string;
    instanceAdmin: boolean;
  },
) {
  await requireWorkflowAccess(tx, input);

  if (input.fromStatusId === input.toStatusId) {
    throw new AppError("BAD_REQUEST", "A status cannot transition to itself");
  }

  if (!input.enabled) {
    await tx
      .delete(transitions)
      .where(
        and(
          eq(transitions.projectId, input.projectId),
          eq(transitions.toStatusId, input.toStatusId),
          input.fromStatusId === null
            ? isNull(transitions.fromStatusId)
            : eq(transitions.fromStatusId, input.fromStatusId),
        ),
      );
    return { enabled: false };
  }

  await tx
    .insert(transitions)
    .values({
      id: newId(),
      projectId: input.projectId,
      name: null,
      fromStatusId: input.fromStatusId,
      toStatusId: input.toStatusId,
      rules: input.rules ?? {},
    })
    .onConflictDoUpdate({
      target: [transitions.projectId, transitions.fromStatusId, transitions.toStatusId],
      set: { rules: input.rules ?? {} },
    });

  return { enabled: true };
}
