import {
  automationRuleRuns,
  automationRules,
  components,
  type Database,
  type IssuePriority,
  issueFieldValues,
  issueLabels,
  issues,
  labels,
  projectFields,
  projectIssueTypes,
  type StatusCategory,
  sprints,
  statuses,
  transitions,
  users,
} from "@app/db";
import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import { publishProjectEvent, writeIssueEvent } from "./events";
import { newId } from "./ids";
import { ensureWatcher, notifyUser } from "./notifications";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";
import { chooseTransition, resolvedAtForMove } from "./workflows";

export type AutomationActor = {
  projectId: string;
  actorId: string;
  instanceAdmin: boolean;
};

export type AutomationTrigger = "issue_created" | "issue_status_changed" | "comment_added";

export type AutomationCondition =
  | { type: "issue_type"; issueTypeId: string }
  | { type: "priority"; priority: IssuePriority }
  | { type: "label"; labelId: string }
  | { type: "component"; componentId: string }
  | { type: "sprint"; sprintId: string }
  | { type: "status"; statusId: string }
  | { type: "field"; fieldId: string; value: string | number | boolean | string[] };

export type AutomationConditions = {
  mode: "all" | "any";
  items: AutomationCondition[];
};

export type AutomationRuleWrite = {
  name: string;
  enabled?: boolean;
  trigger?: AutomationTrigger;
  conditions?: AutomationConditions;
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

export type AutomationRunLog = {
  ruleId: string;
  ruleName: string;
  status: "applied" | "skipped";
  reason?: string;
  actions: string[];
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
  runs: AutomationRunLog[];
};

export type AutomationContext = {
  projectId: string;
  actorId: string;
  issueId: string | null;
  issueTypeId: string;
  priority: IssuePriority;
  statusId: string;
  statusCategory: StatusCategory;
  assigneeId: string | null;
  labelIds: string[];
  componentId: string | null;
  sprintId: string | null;
  fieldValues: Map<string, unknown>;
};

export type AutomationPreview = {
  trigger: AutomationTrigger;
  rules: Array<{
    ruleId: string;
    ruleName: string;
    matched: boolean;
    assignment: string | null;
    priority: IssuePriority | null;
    statusId: string | null;
    notifyUserId: string | null;
    reason: string | null;
  }>;
};

const triggers = new Set<AutomationTrigger>([
  "issue_created",
  "issue_status_changed",
  "comment_added",
]);
const priorities = new Set<IssuePriority>(["lowest", "low", "medium", "high", "highest"]);
const maxConditionItems = 20;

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

async function belongsToProject(
  db: Pick<Database, "select">,
  table:
    | typeof projectIssueTypes
    | typeof labels
    | typeof components
    | typeof sprints
    | typeof statuses
    | typeof projectFields,
  id: string,
  projectId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: table.id })
    .from(table)
    .where(and(eq(table.id, id), eq(table.projectId, projectId)))
    .limit(1);
  return Boolean(row);
}

async function validateConditions(
  db: Pick<Database, "select">,
  projectId: string,
  conditions: AutomationConditions,
): Promise<void> {
  if (conditions.mode !== "all" && conditions.mode !== "any") {
    throw new AppError("BAD_REQUEST", "Unsupported condition mode", {
      reason: "CONDITION_MODE",
    });
  }
  if (conditions.items.length > maxConditionItems) {
    throw new AppError("BAD_REQUEST", "Too many conditions", {
      reason: "TOO_MANY_CONDITIONS",
    });
  }

  for (const condition of conditions.items) {
    if (condition.type === "priority") {
      if (!priorities.has(condition.priority)) {
        throw new AppError("BAD_REQUEST", "Unsupported priority condition");
      }
      continue;
    }

    if (condition.type === "field") {
      const field = await belongsToProject(db, projectFields, condition.fieldId, projectId);
      if (!field) {
        throw new AppError("BAD_REQUEST", "Custom field not found", {
          reason: "FIELD_NOT_FOUND",
        });
      }
      const value = condition.value;
      if (Array.isArray(value)) {
        if (value.some((entry) => typeof entry !== "string")) {
          throw new AppError("BAD_REQUEST", "Unsupported field condition value");
        }
      } else if (!["string", "number", "boolean"].includes(typeof value)) {
        throw new AppError("BAD_REQUEST", "Unsupported field condition value");
      }
      continue;
    }

    const table =
      condition.type === "issue_type"
        ? projectIssueTypes
        : condition.type === "label"
          ? labels
          : condition.type === "component"
            ? components
            : condition.type === "sprint"
              ? sprints
              : statuses;
    const id =
      condition.type === "issue_type"
        ? condition.issueTypeId
        : condition.type === "label"
          ? condition.labelId
          : condition.type === "component"
            ? condition.componentId
            : condition.type === "sprint"
              ? condition.sprintId
              : condition.statusId;

    if (!(await belongsToProject(db, table, id, projectId))) {
      throw new AppError("BAD_REQUEST", "Condition target not found", {
        reason: "CONDITION_TARGET_NOT_FOUND",
      });
    }
  }
}

function conditionsFromWrite(input: AutomationRuleWrite): AutomationConditions {
  if (input.conditions) {
    return input.conditions;
  }

  const items: AutomationCondition[] = [];
  if (input.conditionIssueTypeId) {
    items.push({ type: "issue_type", issueTypeId: input.conditionIssueTypeId });
  }
  if (input.conditionPriority) {
    items.push({ type: "priority", priority: input.conditionPriority });
  }
  return { mode: "all", items };
}

function conditionsForRule(rule: typeof automationRules.$inferSelect): AutomationConditions {
  const stored = rule.conditions as AutomationConditions | null;
  if (stored && Array.isArray(stored.items) && stored.items.length > 0) {
    return stored;
  }
  const items: AutomationCondition[] = [];
  if (rule.conditionIssueTypeId) {
    items.push({ type: "issue_type", issueTypeId: rule.conditionIssueTypeId });
  }
  if (rule.conditionPriority) {
    items.push({ type: "priority", priority: rule.conditionPriority });
  }
  return { mode: "all", items };
}

async function validateRule(
  db: Pick<Database, "select">,
  projectId: string,
  input: AutomationRuleWrite,
): Promise<AutomationConditions> {
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Rule name is required", { reason: "NAME_REQUIRED" });
  }
  if (name.length > 80) {
    throw new AppError("BAD_REQUEST", "Rule name is too long", { reason: "NAME_TOO_LONG" });
  }
  if (input.trigger && !triggers.has(input.trigger)) {
    throw new AppError("BAD_REQUEST", "Unsupported automation trigger", {
      reason: "TRIGGER_INVALID",
    });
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

  const conditions = conditionsFromWrite(input);
  await validateConditions(db, projectId, conditions);
  return conditions;
}

export async function listAutomationRules(db: Pick<Database, "select">, input: AutomationActor) {
  await requireAutomationAdmin(db, input);
  return db
    .select()
    .from(automationRules)
    .where(eq(automationRules.projectId, input.projectId))
    .orderBy(asc(automationRules.createdAt));
}

export async function listAutomationRuns(
  db: Pick<Database, "select">,
  input: AutomationActor & { limit?: number },
) {
  await requireAutomationAdmin(db, input);
  return db
    .select({
      id: automationRuleRuns.id,
      ruleName: automationRules.name,
      issueId: automationRuleRuns.issueId,
      trigger: automationRuleRuns.trigger,
      status: automationRuleRuns.status,
      reason: automationRuleRuns.reason,
      details: automationRuleRuns.details,
      createdAt: automationRuleRuns.createdAt,
    })
    .from(automationRuleRuns)
    .leftJoin(automationRules, eq(automationRuleRuns.ruleId, automationRules.id))
    .where(eq(automationRuleRuns.projectId, input.projectId))
    .orderBy(desc(automationRuleRuns.createdAt))
    .limit(Math.min(Math.max(input.limit ?? 20, 1), 100));
}

export async function createAutomationRule(
  tx: Transaction,
  input: AutomationActor & AutomationRuleWrite,
) {
  await requireAutomationAdmin(tx, input);
  const conditions = await validateRule(tx, input.projectId, input);

  const [rule] = await tx
    .insert(automationRules)
    .values({
      id: newId(),
      projectId: input.projectId,
      name: input.name.trim(),
      enabled: input.enabled ?? true,
      trigger: input.trigger ?? "issue_created",
      conditions,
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
    trigger: input.trigger ?? (existing.trigger as AutomationTrigger),
    conditions: input.conditions ?? conditionsForRule(existing),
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

  const conditions = await validateRule(tx, input.projectId, merged);

  const [rule] = await tx
    .update(automationRules)
    .set({
      name: merged.name.trim(),
      enabled: merged.enabled ?? true,
      trigger: merged.trigger ?? "issue_created",
      conditions,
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

function matchesConditions(conditions: AutomationConditions, context: AutomationContext): boolean {
  if (conditions.items.length === 0) {
    return true;
  }

  const matches = conditions.items.map((condition) => {
    switch (condition.type) {
      case "issue_type":
        return context.issueTypeId === condition.issueTypeId;
      case "priority":
        return context.priority === condition.priority;
      case "label":
        return context.labelIds.includes(condition.labelId);
      case "component":
        return context.componentId === condition.componentId;
      case "sprint":
        return context.sprintId === condition.sprintId;
      case "status":
        return context.statusId === condition.statusId;
      case "field": {
        const value = context.fieldValues.get(condition.fieldId);
        if (Array.isArray(value)) {
          return value.includes(condition.value as never);
        }
        if (value === null || value === undefined) {
          return false;
        }
        return String(value) === String(condition.value);
      }
      default:
        return false;
    }
  });

  return conditions.mode === "all" ? matches.every(Boolean) : matches.some(Boolean);
}

function ruleActions(
  rule: typeof automationRules.$inferSelect,
  options: { allowStatus: boolean },
): string[] {
  const actions: string[] = [];
  if (rule.assignToReporter) actions.push("assign_reporter");
  if (rule.assignUserId) actions.push("assign_user");
  if (rule.setPriority) actions.push("set_priority");
  if (rule.setStatusId && options.allowStatus) actions.push("set_status");
  if (rule.notifyUserId) actions.push("notify");
  return actions;
}

async function logRun(
  tx: Transaction,
  input: {
    ruleId: string;
    projectId: string;
    issueId: string | null;
    trigger: AutomationTrigger;
    status: "applied" | "skipped";
    reason?: string;
    details?: Record<string, unknown>;
  },
): Promise<void> {
  await tx.insert(automationRuleRuns).values({
    id: newId(),
    ruleId: input.ruleId,
    projectId: input.projectId,
    issueId: input.issueId,
    trigger: input.trigger,
    status: input.status,
    reason: input.reason ?? null,
    details: input.details ?? {},
  });
}

async function enabledRules(tx: Transaction, projectId: string, trigger: AutomationTrigger) {
  return tx
    .select()
    .from(automationRules)
    .where(
      and(
        eq(automationRules.projectId, projectId),
        eq(automationRules.enabled, true),
        eq(automationRules.trigger, trigger),
      ),
    )
    .orderBy(asc(automationRules.createdAt));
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
    labelIds: string[];
    componentId: string | null;
    sprintId: string | null;
    fieldValues: Map<string, unknown>;
    now?: Date;
  },
): Promise<CreationAutomationPlan> {
  const now = input.now ?? new Date();
  const rules = await enabledRules(tx, input.projectId, "issue_created");
  const context: AutomationContext = {
    projectId: input.projectId,
    actorId: input.actorId,
    issueId: null,
    issueTypeId: input.issueTypeId,
    priority: input.priority,
    statusId: input.statusId,
    statusCategory: input.statusCategory,
    assigneeId: input.assigneeId,
    labelIds: input.labelIds,
    componentId: input.componentId,
    sprintId: input.sprintId,
    fieldValues: input.fieldValues,
  };

  let assigneeId = input.assigneeId;
  let priority = input.priority;
  let statusId = input.statusId;
  let statusName = input.statusName;
  let statusCategory = input.statusCategory;
  let resolvedAt: Date | null = null;
  const notifications: AutomationNotification[] = [];
  const appliedRuleIds: string[] = [];
  const runs: AutomationRunLog[] = [];

  for (const rule of rules) {
    if (!matchesConditions(conditionsForRule(rule), context)) {
      continue;
    }

    const actions: string[] = [];
    let applyAssignee = false;
    let applyPriority = false;
    let applyStatus = false;
    let applyNotify = false;
    let skipReason: string | undefined;

    if (rule.assignToReporter) {
      assigneeId = input.actorId;
      applyAssignee = true;
    } else if (rule.assignUserId) {
      assigneeId = rule.assignUserId;
      applyAssignee = true;
    }

    if (rule.setPriority) {
      priority = rule.setPriority;
      applyPriority = true;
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
          applyStatus = true;
        } else {
          skipReason = requiresComment
            ? "status_requires_comment"
            : requiresAssignee && !assigneeId
              ? "status_requires_assignee"
              : "status_unreachable";
        }
      } else {
        skipReason = "status_not_found";
      }
    }

    if (rule.notifyUserId) {
      notifications.push({
        userId: rule.notifyUserId,
        ruleId: rule.id,
        ruleName: rule.name,
      });
      applyNotify = true;
    }

    if (applyAssignee) actions.push("assign");
    if (applyPriority) actions.push("set_priority");
    if (applyStatus) actions.push("set_status");
    if (applyNotify) actions.push("notify");

    if (actions.length > 0) {
      appliedRuleIds.push(rule.id);
      runs.push({
        ruleId: rule.id,
        ruleName: rule.name,
        status: "applied",
        actions,
        reason: skipReason,
      });
    } else if (skipReason) {
      runs.push({
        ruleId: rule.id,
        ruleName: rule.name,
        status: "skipped",
        actions: [],
        reason: skipReason,
      });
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
    runs,
  };
}

export async function loadAutomationContext(
  executor: Pick<Database, "select">,
  input: { projectId: string; actorId: string; issueId: string },
): Promise<AutomationContext | null> {
  const [issue] = await executor
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);
  if (!issue) {
    return null;
  }

  const [status] = await executor
    .select({ id: statuses.id, category: statuses.category })
    .from(statuses)
    .where(eq(statuses.id, issue.statusId))
    .limit(1);
  if (!status) {
    return null;
  }

  const labelRows = await executor
    .select({ labelId: issueLabels.labelId })
    .from(issueLabels)
    .where(eq(issueLabels.issueId, issue.id));
  const fieldRows = await executor
    .select({ fieldId: issueFieldValues.fieldId, value: issueFieldValues.value })
    .from(issueFieldValues)
    .where(eq(issueFieldValues.issueId, issue.id));

  return {
    projectId: input.projectId,
    actorId: input.actorId,
    issueId: issue.id,
    issueTypeId: issue.issueTypeId ?? "",
    priority: issue.priority,
    statusId: issue.statusId,
    statusCategory: status.category,
    assigneeId: issue.assigneeId,
    labelIds: labelRows.map((row) => row.labelId),
    componentId: issue.componentId,
    sprintId: issue.sprintId,
    fieldValues: new Map(fieldRows.map((row) => [row.fieldId, row.value])),
  };
}

export async function runIssueAutomation(
  tx: Transaction,
  input: {
    projectId: string;
    actorId: string;
    issueId: string;
    trigger: Exclude<AutomationTrigger, "issue_created">;
    issueKey: string;
    issueTitle: string;
  },
): Promise<{ appliedRuleIds: string[]; notifications: number }> {
  const context = await loadAutomationContext(tx, input);
  if (!context) {
    return { appliedRuleIds: [], notifications: 0 };
  }

  const rules = await enabledRules(tx, input.projectId, input.trigger);
  let assigneeId = context.assigneeId;
  let priority = context.priority;
  const notificationRecipients = new Set<string>();
  const appliedRuleIds: string[] = [];

  for (const rule of rules) {
    if (!matchesConditions(conditionsForRule(rule), context)) {
      continue;
    }

    const actions = ruleActions(rule, { allowStatus: false });
    if (actions.length === 0) {
      if (rule.setStatusId) {
        await logRun(tx, {
          ruleId: rule.id,
          projectId: input.projectId,
          issueId: input.issueId,
          trigger: input.trigger,
          status: "skipped",
          reason: "status_action_not_supported_for_trigger",
        });
      }
      continue;
    }

    if (rule.assignToReporter) {
      assigneeId = input.actorId;
    } else if (rule.assignUserId) {
      assigneeId = rule.assignUserId;
    }
    if (rule.setPriority) {
      priority = rule.setPriority;
    }
    if (rule.notifyUserId) {
      notificationRecipients.add(rule.notifyUserId);
    }

    appliedRuleIds.push(rule.id);
    await logRun(tx, {
      ruleId: rule.id,
      projectId: input.projectId,
      issueId: input.issueId,
      trigger: input.trigger,
      status: "applied",
      details: { actions },
    });
  }

  const changed: string[] = [];
  if (assigneeId !== context.assigneeId) changed.push("assigneeId");
  if (priority !== context.priority) changed.push("priority");

  if (changed.length > 0) {
    const now = new Date();
    await tx
      .update(issues)
      .set({
        assigneeId,
        priority,
        updatedAt: now,
        version: sqlIncrement(),
      })
      .where(eq(issues.id, input.issueId));

    if (assigneeId && assigneeId !== context.assigneeId) {
      await ensureWatcher(tx, input.issueId, assigneeId);
      await notifyUser(tx, {
        userId: assigneeId,
        actorId: input.actorId,
        issueId: input.issueId,
        type: "issue_assigned",
        payload: { key: input.issueKey, title: input.issueTitle },
      });
    }

    await writeIssueEvent(tx, {
      issueId: input.issueId,
      actorId: input.actorId,
      type: "issue_updated",
      payload: { fields: changed, automationRuleIds: appliedRuleIds },
    });
    await publishProjectEvent(tx, {
      projectId: input.projectId,
      type: "issue.updated",
      issueId: input.issueId,
      actorId: input.actorId,
    });
  }

  let notifications = 0;
  for (const userId of notificationRecipients) {
    await notifyUser(tx, {
      userId,
      actorId: input.actorId,
      issueId: input.issueId,
      type: "automation_notified",
      payload: {
        key: input.issueKey,
        title: input.issueTitle,
        trigger: input.trigger,
      },
    });
    notifications += 1;
  }

  return { appliedRuleIds, notifications };
}

function sqlIncrement() {
  return sql`${issues.version} + 1`;
}

export async function recordAutomationRuns(
  tx: Transaction,
  input: {
    projectId: string;
    issueId: string;
    trigger: AutomationTrigger;
    runs: AutomationRunLog[];
  },
): Promise<void> {
  for (const run of input.runs) {
    await logRun(tx, {
      ruleId: run.ruleId,
      projectId: input.projectId,
      issueId: input.issueId,
      trigger: input.trigger,
      status: run.status,
      reason: run.reason,
      details: { actions: run.actions },
    });
  }
}

export async function previewAutomation(
  db: Pick<Database, "select">,
  input: AutomationActor & {
    issueId: string;
    trigger: AutomationTrigger;
  },
): Promise<AutomationPreview> {
  await requireAutomationAdmin(db, input);
  const context = await loadAutomationContext(db, input);
  if (!context) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const rules = await db
    .select()
    .from(automationRules)
    .where(
      and(
        eq(automationRules.projectId, input.projectId),
        eq(automationRules.enabled, true),
        eq(automationRules.trigger, input.trigger),
      ),
    )
    .orderBy(asc(automationRules.createdAt));

  return {
    trigger: input.trigger,
    rules: rules.map((rule) => {
      const matched = matchesConditions(conditionsForRule(rule), context);
      const allowStatus = input.trigger === "issue_created";
      const statusSupported = allowStatus || !rule.setStatusId;
      return {
        ruleId: rule.id,
        ruleName: rule.name,
        matched,
        assignment: rule.assignToReporter
          ? "reporter"
          : rule.assignUserId
            ? rule.assignUserId
            : null,
        priority: rule.setPriority ?? null,
        statusId: statusSupported ? rule.setStatusId : null,
        notifyUserId: rule.notifyUserId,
        reason: matched
          ? statusSupported
            ? null
            : "status_action_skipped_for_trigger"
          : "conditions_not_matched",
      };
    }),
  };
}

export async function listAutomationConditionOptions(
  db: Pick<Database, "select">,
  input: AutomationActor,
) {
  await requireAutomationAdmin(db, input);
  const [labelRows, componentRows, sprintRows, fieldRows] = await Promise.all([
    db
      .select({ id: labels.id, name: labels.name })
      .from(labels)
      .where(eq(labels.projectId, input.projectId))
      .orderBy(asc(labels.name)),
    db
      .select({ id: components.id, name: components.name })
      .from(components)
      .where(eq(components.projectId, input.projectId))
      .orderBy(asc(components.name)),
    db
      .select({ id: sprints.id, name: sprints.name })
      .from(sprints)
      .where(eq(sprints.projectId, input.projectId))
      .orderBy(desc(sprints.startDate)),
    db
      .select({ id: projectFields.id, name: projectFields.name, type: projectFields.type })
      .from(projectFields)
      .where(and(eq(projectFields.projectId, input.projectId), isNull(projectFields.archivedAt)))
      .orderBy(asc(projectFields.position)),
  ]);

  return {
    labels: labelRows,
    components: componentRows,
    sprints: sprintRows,
    fields: fieldRows,
  };
}
