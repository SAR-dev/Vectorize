import {
  automationRules,
  type Database,
  type IssuePriority,
  projectIssueTypes,
  type StatusCategory,
  statuses,
  transitions,
  users,
} from "@app/db";
import { and, asc, eq, isNull, or } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { newId } from "./ids";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";
import { chooseTransition, resolvedAtForMove } from "./workflows";

export type AutomationActor = {
  projectId: string;
  actorId: string;
  instanceAdmin: boolean;
};

export type AutomationRuleWrite = {
  name: string;
  enabled?: boolean;
  conditionIssueTypeId?: string | null;
  conditionPriority?: IssuePriority | null;
  assignUserId?: string | null;
  assignToReporter?: boolean;
  setPriority?: IssuePriority | null;
  setStatusId?: string | null;
  notifyUserId?: string | null;
};

export type AutomationNotification = {
  userId: string;
  ruleId: string;
  ruleName: string;
};

export type CreationAutomationPlan = {
  assigneeId: string | null;
  priority: IssuePriority;
  statusId: string;
  statusName: string;
  statusCategory: StatusCategory;
  resolvedAt: Date | null;
  notifications: AutomationNotification[];
  appliedRuleIds: string[];
};

const priorities = new Set<IssuePriority>(["lowest", "low", "medium", "high", "highest"]);

async function requireAutomationAdmin(
  db: Pick<Database, "select">,
  input: AutomationActor,
): Promise<void> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "manage_automation");
}

async function ensureRuleUser(
  db: Pick<Database, "select">,
  projectId: string,
  userId: string,
): Promise<void> {
  const [user] = await db
    .select({ id: users.id, status: users.status, isAdmin: users.isAdmin })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (user?.status !== "active") {
    throw new AppError("BAD_REQUEST", "User not found", { reason: "USER_NOT_FOUND" });
  }

  const context = await resolveProjectContext(db, {
    projectId,
    userId,
    instanceAdmin: user.isAdmin,
  });
  if (!context) {
    throw new AppError("BAD_REQUEST", "User cannot view this project", {
      reason: "USER_NO_ACCESS",
    });
  }
}

async function validateRule(
  db: Pick<Database, "select">,
  projectId: string,
  input: AutomationRuleWrite,
): Promise<void> {
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Rule name is required", { reason: "NAME_REQUIRED" });
  }
  if (name.length > 80) {
    throw new AppError("BAD_REQUEST", "Rule name is too long", { reason: "NAME_TOO_LONG" });
  }
  if (input.conditionPriority && !priorities.has(input.conditionPriority)) {
    throw new AppError("BAD_REQUEST", "Unsupported condition priority");
  }
  if (input.setPriority && !priorities.has(input.setPriority)) {
    throw new AppError("BAD_REQUEST", "Unsupported action priority");
  }
  if (input.assignToReporter && input.assignUserId) {
    throw new AppError("BAD_REQUEST", "Choose either the reporter or a specific assignee", {
      reason: "ASSIGN_CONFLICT",
    });
  }

  const hasAction =
    Boolean(input.assignUserId) ||
    Boolean(input.assignToReporter) ||
    Boolean(input.setPriority) ||
    Boolean(input.setStatusId) ||
    Boolean(input.notifyUserId);
  if (!hasAction) {
    throw new AppError("BAD_REQUEST", "Add at least one action", { reason: "ACTION_REQUIRED" });
  }

  if (input.conditionIssueTypeId) {
    const [type] = await db
      .select({ id: projectIssueTypes.id })
      .from(projectIssueTypes)
      .where(
        and(
          eq(projectIssueTypes.id, input.conditionIssueTypeId),
          eq(projectIssueTypes.projectId, projectId),
        ),
      )
      .limit(1);
    if (!type) {
      throw new AppError("BAD_REQUEST", "Issue type not found", {
        reason: "ISSUE_TYPE_NOT_FOUND",
      });
    }
  }

  if (input.setStatusId) {
    const [status] = await db
      .select({ id: statuses.id })
      .from(statuses)
      .where(and(eq(statuses.id, input.setStatusId), eq(statuses.projectId, projectId)))
      .limit(1);
    if (!status) {
      throw new AppError("BAD_REQUEST", "Status not found", { reason: "STATUS_NOT_FOUND" });
    }
  }

  if (input.assignUserId) {
    await ensureRuleUser(db, projectId, input.assignUserId);
  }
  if (input.notifyUserId) {
    await ensureRuleUser(db, projectId, input.notifyUserId);
  }
}

export async function listAutomationRules(db: Pick<Database, "select">, input: AutomationActor) {
  await requireAutomationAdmin(db, input);
  return db
    .select()
    .from(automationRules)
    .where(eq(automationRules.projectId, input.projectId))
    .orderBy(asc(automationRules.createdAt));
}

export async function createAutomationRule(
  tx: Transaction,
  input: AutomationActor & AutomationRuleWrite,
) {
  await requireAutomationAdmin(tx, input);
  await validateRule(tx, input.projectId, input);

  const [rule] = await tx
    .insert(automationRules)
    .values({
      id: newId(),
      projectId: input.projectId,
      name: input.name.trim(),
      enabled: input.enabled ?? true,
      trigger: "issue_created",
      conditionIssueTypeId: input.conditionIssueTypeId ?? null,
      conditionPriority: input.conditionPriority ?? null,
      assignUserId: input.assignToReporter ? null : (input.assignUserId ?? null),
      assignToReporter: input.assignToReporter ?? false,
      setPriority: input.setPriority ?? null,
      setStatusId: input.setStatusId ?? null,
      notifyUserId: input.notifyUserId ?? null,
    })
    .returning();

  if (!rule) {
    throw new AppError("INTERNAL", "Could not create the automation rule");
  }
  return rule;
}

export async function updateAutomationRule(
  tx: Transaction,
  input: AutomationActor & Partial<AutomationRuleWrite> & { ruleId: string },
) {
  await requireAutomationAdmin(tx, input);
  const [existing] = await tx
    .select()
    .from(automationRules)
    .where(
      and(eq(automationRules.id, input.ruleId), eq(automationRules.projectId, input.projectId)),
    )
    .limit(1);

  if (!existing) {
    throw new AppError("NOT_FOUND", "Automation rule not found");
  }

  const merged: AutomationRuleWrite = {
    name: input.name ?? existing.name,
    enabled: input.enabled ?? existing.enabled,
    conditionIssueTypeId:
      input.conditionIssueTypeId === undefined
        ? existing.conditionIssueTypeId
        : input.conditionIssueTypeId,
    conditionPriority:
      input.conditionPriority === undefined ? existing.conditionPriority : input.conditionPriority,
    assignUserId: input.assignUserId === undefined ? existing.assignUserId : input.assignUserId,
    assignToReporter: input.assignToReporter ?? existing.assignToReporter,
    setPriority: input.setPriority === undefined ? existing.setPriority : input.setPriority,
    setStatusId: input.setStatusId === undefined ? existing.setStatusId : input.setStatusId,
    notifyUserId: input.notifyUserId === undefined ? existing.notifyUserId : input.notifyUserId,
  };

  if (merged.assignToReporter) {
    merged.assignUserId = null;
  }

  await validateRule(tx, input.projectId, merged);

  const [rule] = await tx
    .update(automationRules)
    .set({
      name: merged.name.trim(),
      enabled: merged.enabled ?? true,
      conditionIssueTypeId: merged.conditionIssueTypeId ?? null,
      conditionPriority: merged.conditionPriority ?? null,
      assignUserId: merged.assignToReporter ? null : (merged.assignUserId ?? null),
      assignToReporter: merged.assignToReporter ?? false,
      setPriority: merged.setPriority ?? null,
      setStatusId: merged.setStatusId ?? null,
      notifyUserId: merged.notifyUserId ?? null,
      updatedAt: new Date(),
    })
    .where(eq(automationRules.id, existing.id))
    .returning();

  if (!rule) {
    throw new AppError("NOT_FOUND", "Automation rule not found");
  }
  return rule;
}

export async function deleteAutomationRule(
  tx: Transaction,
  input: AutomationActor & { ruleId: string },
) {
  await requireAutomationAdmin(tx, input);
  const [removed] = await tx
    .delete(automationRules)
    .where(
      and(eq(automationRules.id, input.ruleId), eq(automationRules.projectId, input.projectId)),
    )
    .returning({ id: automationRules.id });

  if (!removed) {
    throw new AppError("NOT_FOUND", "Automation rule not found");
  }
  return { ok: true as const };
}

export async function planCreationAutomation(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    issueTypeId: string;
    priority: IssuePriority;
    statusId: string;
    statusName: string;
    statusCategory: StatusCategory;
    assigneeId: string | null;
    now?: Date;
  },
): Promise<CreationAutomationPlan> {
  const now = input.now ?? new Date();
  const rules = await tx
    .select()
    .from(automationRules)
    .where(and(eq(automationRules.projectId, input.projectId), eq(automationRules.enabled, true)))
    .orderBy(asc(automationRules.createdAt));

  let assigneeId = input.assigneeId;
  let priority = input.priority;
  let statusId = input.statusId;
  let statusName = input.statusName;
  let statusCategory = input.statusCategory;
  let resolvedAt: Date | null = null;
  const notifications: AutomationNotification[] = [];
  const appliedRuleIds: string[] = [];

  for (const rule of rules) {
    if (rule.conditionIssueTypeId && rule.conditionIssueTypeId !== input.issueTypeId) {
      continue;
    }
    if (rule.conditionPriority && rule.conditionPriority !== input.priority) {
      continue;
    }

    let applied = false;

    if (rule.assignToReporter) {
      assigneeId = input.actorId;
      applied = true;
    } else if (rule.assignUserId) {
      assigneeId = rule.assignUserId;
      applied = true;
    }

    if (rule.setPriority) {
      priority = rule.setPriority;
      applied = true;
    }

    if (rule.setStatusId && rule.setStatusId !== statusId) {
      const [target] = await tx
        .select({ id: statuses.id, name: statuses.name, category: statuses.category })
        .from(statuses)
        .where(and(eq(statuses.id, rule.setStatusId), eq(statuses.projectId, input.projectId)))
        .limit(1);

      if (target) {
        const rows = await tx
          .select({
            fromStatusId: transitions.fromStatusId,
            toStatusId: transitions.toStatusId,
            rules: transitions.rules,
          })
          .from(transitions)
          .where(
            and(
              eq(transitions.projectId, input.projectId),
              eq(transitions.toStatusId, target.id),
              or(isNull(transitions.fromStatusId), eq(transitions.fromStatusId, statusId)),
            ),
          );

        const choice = chooseTransition(rows, statusId, target.id);
        const requiresAssignee = choice?.transition.rules.requireAssignee ?? false;
        const requiresComment = choice?.transition.rules.requireComment ?? false;
        if (choice && !requiresComment && (!requiresAssignee || assigneeId)) {
          resolvedAt = resolvedAtForMove({
            fromCategory: statusCategory,
            toCategory: target.category,
            currentResolvedAt: null,
            now,
          });
          statusId = target.id;
          statusName = target.name;
          statusCategory = target.category;
          applied = true;
        }
      }
    }

    if (rule.notifyUserId) {
      notifications.push({
        userId: rule.notifyUserId,
        ruleId: rule.id,
        ruleName: rule.name,
      });
      applied = true;
    }

    if (applied) {
      appliedRuleIds.push(rule.id);
    }
  }

  return {
    assigneeId,
    priority,
    statusId,
    statusName,
    statusCategory,
    resolvedAt,
    notifications,
    appliedRuleIds,
  };
}
