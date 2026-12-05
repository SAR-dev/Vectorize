import {
  components,
  type Database,
  type IssuePriority,
  type IssueType,
  issueEvents,
  issueLabels,
  issueLinks,
  issueSecurityLevels,
  issues,
  labels,
  memberships,
  type ProjectField,
  projectIssueTypes,
  projects,
  projectVersions,
  type StatusCategory,
  sprints,
  statuses,
  users,
} from "@app/db";
import { type JSONContent, toPlainText, validateDoc } from "@app/editor";
import { and, desc, eq, inArray, isNotNull, isNull, or, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { assertCan, can } from "./authz";
import { planCreationAutomation, recordAutomationRuns, runIssueAutomation } from "./automation";
import { syncEntityLinks } from "./entity-links";
import { AppError, isAppError } from "./errors";
import { publishProjectEvent, writeIssueEvent } from "./events";
import { newId } from "./ids";
import {
  applyIssueFieldValues,
  customFieldSearchText,
  type IssueFieldValueInput,
  type IssueListField,
  issueCustomSearchText,
  listIssueFieldValues,
  listIssueFieldValuesForIssues,
  resolveIssueType,
  validateIssueFieldValues,
} from "./issue-types";
import { ensureWatcher, notifyIssueWatchers, notifyUser } from "./notifications";
import { type ProjectContext, resolveProjectContext } from "./projects";
import { parseQuery, QueryParseError } from "./query/parser";
import { buildIssueFilter } from "./query/sql";
import { generateKeyBetween, nextRankForProject, rebalanceRanks } from "./rank";
import { tokenizeForSearch } from "./search/tokenize";
import { assertIssueVisible, issueSecurityCondition } from "./security";
import type { Transaction } from "./transaction";
import { transitionIssue } from "./workflows";

function isUniqueViolation(error: unknown): boolean {
  const candidate = error as { code?: unknown; cause?: { code?: unknown } } | null;
  return candidate?.code === "23505" || candidate?.cause?.code === "23505";
}

const hierarchyParents: Record<IssueType, IssueType[]> = {
  epic: [],
  story: ["epic"],
  task: ["epic"],
  bug: ["epic"],
  subtask: ["story", "task", "bug"],
};

export type IssueKey = {
  projectKey: string;
  number: number;
};

export function formatIssueKey(projectKey: string, number: number): string {
  return `${projectKey}-${number}`;
}

export function parseIssueKey(key: string): IssueKey | null {
  const match = /^([A-Z0-9]+)-(\d+)$/i.exec(key.trim());
  if (!match) {
    return null;
  }

  const projectKey = (match[1] ?? "").toUpperCase();
  const number = Number(match[2]);

  if (!projectKey || !Number.isInteger(number) || number < 1) {
    return null;
  }

  return { projectKey, number };
}

export function validateHierarchy(type: IssueType, parentType: IssueType | null): void {
  if (type === "epic" && parentType) {
    throw new AppError("BAD_REQUEST", "An epic cannot have a parent", {
      reason: "HIERARCHY",
    });
  }

  if (type === "subtask" && !parentType) {
    throw new AppError("BAD_REQUEST", "A subtask needs a parent issue", {
      reason: "HIERARCHY",
    });
  }

  if (parentType && !hierarchyParents[type].includes(parentType)) {
    throw new AppError("BAD_REQUEST", `A ${type} cannot be a child of a ${parentType}`, {
      reason: "HIERARCHY",
    });
  }
}

type ReadExecutor = Pick<Database, "select">;

async function requireProject(
  executor: ReadExecutor,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
  action:
    | "view"
    | "create_content"
    | "edit_content"
    | "move_content"
    | "delete_content"
    | "restore"
    | "permanent_delete",
): Promise<ProjectContext> {
  const context = await resolveProjectContext(executor, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });

  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  assertCan(context.access, action);
  return context;
}

async function ensureStatus(tx: Transaction, projectId: string, statusId: string | undefined) {
  const [status] = statusId
    ? await tx
        .select()
        .from(statuses)
        .where(and(eq(statuses.id, statusId), eq(statuses.projectId, projectId)))
        .limit(1)
    : await tx
        .select()
        .from(statuses)
        .where(and(eq(statuses.projectId, projectId), eq(statuses.isInitial, true)))
        .limit(1);

  if (!status) {
    throw new AppError("BAD_REQUEST", "Choose a status for this project", {
      reason: "STATUS_REQUIRED",
    });
  }

  return status;
}

async function ensureParent(
  tx: Transaction,
  projectId: string,
  parentId: string | null | undefined,
  childType: IssueType,
) {
  if (!parentId) {
    validateHierarchy(childType, null);
    return null;
  }

  const [parent] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, parentId), eq(issues.projectId, projectId), isNull(issues.deletedAt)))
    .limit(1);

  if (!parent) {
    throw new AppError("BAD_REQUEST", "Parent issue not found", { reason: "PARENT_NOT_FOUND" });
  }

  validateHierarchy(childType, parent.type);
  return parent;
}

async function ensureSprint(
  tx: Transaction,
  projectId: string,
  sprintId: string | null | undefined,
) {
  if (!sprintId) {
    return null;
  }

  const [sprint] = await tx
    .select({ id: sprints.id })
    .from(sprints)
    .where(and(eq(sprints.id, sprintId), eq(sprints.projectId, projectId)))
    .limit(1);

  if (!sprint) {
    throw new AppError("BAD_REQUEST", "Sprint not found in this project", {
      reason: "SPRINT_NOT_FOUND",
    });
  }

  return sprint;
}

async function ensureComponent(
  tx: Transaction,
  projectId: string,
  componentId: string | null | undefined,
) {
  if (!componentId) {
    return null;
  }
  const [component] = await tx
    .select({ id: components.id })
    .from(components)
    .where(and(eq(components.id, componentId), eq(components.projectId, projectId)))
    .limit(1);
  if (!component) {
    throw new AppError("BAD_REQUEST", "Component not found in this project", {
      reason: "COMPONENT_NOT_FOUND",
    });
  }
  return component;
}

async function ensureVersion(
  tx: Transaction,
  projectId: string,
  versionId: string | null | undefined,
) {
  if (!versionId) {
    return null;
  }
  const [version] = await tx
    .select({ id: projectVersions.id })
    .from(projectVersions)
    .where(and(eq(projectVersions.id, versionId), eq(projectVersions.projectId, projectId)))
    .limit(1);
  if (!version) {
    throw new AppError("BAD_REQUEST", "Version not found in this project", {
      reason: "VERSION_NOT_FOUND",
    });
  }
  return version;
}

async function ensureAssignee(
  tx: Transaction,
  projectId: string,
  assigneeId: string | null | undefined,
): Promise<string | null> {
  if (!assigneeId) {
    return null;
  }

  const [user] = await tx
    .select({ id: users.id, status: users.status, isAdmin: users.isAdmin })
    .from(users)
    .where(eq(users.id, assigneeId))
    .limit(1);

  if (user?.status !== "active") {
    throw new AppError("BAD_REQUEST", "Assignee not found", { reason: "ASSIGNEE_NOT_FOUND" });
  }

  const context = await resolveProjectContext(tx, {
    projectId,
    userId: user.id,
    instanceAdmin: user.isAdmin,
  });

  if (!context || !can(context.access, "view")) {
    throw new AppError("BAD_REQUEST", "Assignee cannot view this project", {
      reason: "ASSIGNEE_NO_ACCESS",
    });
  }

  return user.id;
}

async function ensureLabels(
  tx: Transaction,
  projectId: string,
  labelIds: string[] | undefined,
): Promise<string[]> {
  if (!labelIds || labelIds.length === 0) {
    return [];
  }

  const unique = [...new Set(labelIds)];
  const rows = await tx
    .select({ id: labels.id })
    .from(labels)
    .where(and(eq(labels.projectId, projectId), inArray(labels.id, unique)));

  if (rows.length !== unique.length) {
    throw new AppError("BAD_REQUEST", "One or more labels are invalid", {
      reason: "LABEL_INVALID",
    });
  }

  return unique;
}

export type CreateIssueInput = {
  projectId: string;
  actorId: string;
  instanceAdmin: boolean;
  type: IssueType;
  issueTypeId?: string | null;
  fieldValues?: IssueFieldValueInput[];
  title: string;
  body?: Record<string, unknown> | null;
  bodyText?: string;
  statusId?: string;
  assigneeId?: string | null;
  priority?: IssuePriority;
  estimate?: string | number | null;
  remainingEstimate?: string | number | null;
  startDate?: string | null;
  dueDate?: string | null;
  parentId?: string | null;
  sprintId?: string | null;
  componentId?: string | null;
  fixVersionId?: string | null;
  affectsVersionId?: string | null;
  securityLevelId?: string | null;
  labelIds?: string[];
};

export async function createIssue(
  tx: Transaction,
  input: CreateIssueInput,
): Promise<{ id: string; number: number; key: string }> {
  const context = await requireProject(
    tx,
    {
      projectId: input.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "create_content",
  );

  const title = input.title.trim();
  if (!title) {
    throw new AppError("BAD_REQUEST", "Issue title is required", { reason: "TITLE_REQUIRED" });
  }
  if (title.length > 255) {
    throw new AppError("BAD_REQUEST", "Issue title is too long", { reason: "TITLE_TOO_LONG" });
  }

  if (input.body) {
    validateDoc(input.body);
  }

  if (input.startDate && input.dueDate && input.dueDate < input.startDate) {
    throw new AppError("BAD_REQUEST", "Due date cannot be before start date", {
      reason: "DUE_BEFORE_START",
    });
  }

  const status = await ensureStatus(tx, input.projectId, input.statusId);
  const issueType = await resolveIssueType(tx, {
    projectId: input.projectId,
    issueTypeId: input.issueTypeId,
    type: input.type,
  });
  const parent = await ensureParent(tx, input.projectId, input.parentId, issueType.baseType);
  const sprint = await ensureSprint(tx, input.projectId, input.sprintId);
  const component = await ensureComponent(tx, input.projectId, input.componentId);
  const fixVersion = await ensureVersion(tx, input.projectId, input.fixVersionId);
  const affectsVersion = await ensureVersion(tx, input.projectId, input.affectsVersionId);
  const assigneeId = await ensureAssignee(tx, input.projectId, input.assigneeId);
  const labelIds = await ensureLabels(tx, input.projectId, input.labelIds);
  const fieldValues = await validateIssueFieldValues(tx, {
    projectId: input.projectId,
    values: input.fieldValues ?? [],
    mode: "create",
  });

  const securityLevelId =
    input.securityLevelId === undefined
      ? (context.project.defaultSecurityLevelId ?? null)
      : input.securityLevelId;
  if (securityLevelId) {
    const [level] = await tx
      .select({ id: issueSecurityLevels.id })
      .from(issueSecurityLevels)
      .where(
        and(
          eq(issueSecurityLevels.id, securityLevelId),
          eq(issueSecurityLevels.projectId, input.projectId),
        ),
      )
      .limit(1);
    if (!level) {
      throw new AppError("BAD_REQUEST", "Security level not found", {
        reason: "SECURITY_LEVEL_NOT_FOUND",
      });
    }
    if (input.securityLevelId !== undefined && !can(context.access, "set_issue_security")) {
      throw new AppError("FORBIDDEN", "You cannot set issue security");
    }
  }

  const automation = await planCreationAutomation(tx, {
    projectId: input.projectId,
    actorId: input.actorId,
    issueTypeId: issueType.id,
    priority: input.priority ?? "medium",
    statusId: status.id,
    statusName: status.name,
    statusCategory: status.category,
    assigneeId,
    labelIds,
    componentId: component?.id ?? null,
    sprintId: sprint?.id ?? null,
    fieldValues: new Map(fieldValues.map((entry) => [entry.field.id, entry.value])),
  });

  const [counter] = await tx
    .update(projects)
    .set({ issueCounter: sql`${projects.issueCounter} + 1` })
    .where(eq(projects.id, input.projectId))
    .returning({ issueCounter: projects.issueCounter });

  if (!counter) {
    throw new AppError("INTERNAL", "Could not allocate an issue number");
  }

  const id = newId();
  const number = counter.issueCounter;
  const rank = await nextRankForProject(tx, input.projectId);
  const bodyText = input.bodyText ?? (input.body ? toPlainText(input.body) : "");
  const searchBody = [bodyText, customFieldSearchText(fieldValues)].filter(Boolean).join(" ");

  await tx.insert(issues).values({
    id,
    projectId: input.projectId,
    number,
    type: issueType.baseType,
    issueTypeId: issueType.id,
    title,
    body: input.body ?? null,
    bodyText,
    searchTitle: tokenizeForSearch(title),
    searchBody: tokenizeForSearch(searchBody),
    statusId: automation.statusId,
    assigneeId: automation.assigneeId,
    reporterId: input.actorId,
    priority: automation.priority,
    estimate:
      input.estimate === null || input.estimate === undefined ? null : String(input.estimate),
    remainingEstimate:
      input.remainingEstimate === null || input.remainingEstimate === undefined
        ? null
        : String(input.remainingEstimate),
    startDate: input.startDate ?? null,
    dueDate: input.dueDate ?? null,
    parentId: parent?.id ?? null,
    sprintId: sprint?.id ?? null,
    componentId: component?.id ?? null,
    fixVersionId: fixVersion?.id ?? null,
    affectsVersionId: affectsVersion?.id ?? null,
    resolvedAt: automation.resolvedAt,
    securityLevelId,
    rank,
  });

  if (labelIds.length > 0) {
    await tx.insert(issueLabels).values(labelIds.map((labelId) => ({ issueId: id, labelId })));
  }

  await applyIssueFieldValues(tx, {
    issueId: id,
    projectId: input.projectId,
    actorId: input.actorId,
    values: fieldValues,
    writeEvents: false,
  });

  await syncEntityLinks(tx, {
    sourceType: "issue",
    sourceId: id,
    doc: input.body as JSONContent | undefined,
  });

  await ensureWatcher(tx, id, input.actorId);
  if (automation.assigneeId) {
    await ensureWatcher(tx, id, automation.assigneeId);
  }

  const key = formatIssueKey(context.project.key, number);
  await recordAutomationRuns(tx, {
    projectId: input.projectId,
    issueId: id,
    trigger: "issue_created",
    runs: automation.runs,
  });
  for (const notification of automation.notifications) {
    await notifyUser(tx, {
      userId: notification.userId,
      actorId: input.actorId,
      issueId: id,
      type: "automation_notified",
      payload: {
        key,
        title,
        ruleId: notification.ruleId,
        ruleName: notification.ruleName,
      },
    });
  }

  await writeIssueEvent(tx, {
    issueId: id,
    actorId: input.actorId,
    type: "issue_created",
    payload: {
      key,
      title,
      status: automation.statusName,
      type: issueType.baseType,
      automationRuleIds: automation.appliedRuleIds,
    },
  });
  await publishProjectEvent(tx, {
    projectId: input.projectId,
    type: "issue.created",
    issueId: id,
    actorId: input.actorId,
  });

  return {
    id,
    number,
    key,
  };
}

export type UpdateIssueInput = {
  issueId: string;
  actorId: string;
  instanceAdmin: boolean;
  version: number;
  title?: string;
  body?: Record<string, unknown> | null;
  bodyText?: string;
  type?: IssueType;
  issueTypeId?: string | null;
  fieldValues?: IssueFieldValueInput[];
  assigneeId?: string | null;
  priority?: IssuePriority;
  estimate?: string | number | null;
  remainingEstimate?: string | number | null;
  startDate?: string | null;
  dueDate?: string | null;
  parentId?: string | null;
  sprintId?: string | null;
  componentId?: string | null;
  fixVersionId?: string | null;
  affectsVersionId?: string | null;
  securityLevelId?: string | null;
  labelIds?: string[];
};

async function assertNoParentCycle(
  tx: Transaction,
  issueId: string,
  parentId: string | null,
): Promise<void> {
  let current = parentId;
  const seen = new Set<string>();

  while (current) {
    if (current === issueId) {
      throw new AppError("BAD_REQUEST", "An issue cannot be its own ancestor", {
        reason: "HIERARCHY_CYCLE",
      });
    }

    if (seen.has(current)) {
      throw new AppError("BAD_REQUEST", "The parent chain has a cycle", {
        reason: "HIERARCHY_CYCLE",
      });
    }

    seen.add(current);

    const [row] = await tx
      .select({ parentId: issues.parentId })
      .from(issues)
      .where(eq(issues.id, current))
      .limit(1);

    current = row?.parentId ?? null;
  }
}

export async function updateIssue(
  tx: Transaction,
  input: UpdateIssueInput,
): Promise<{ version: number; updatedAt: Date }> {
  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const context = await requireProject(
    tx,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "edit_content",
  );

  await assertIssueVisible(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
    context: context.access,
  });

  const resolvedType =
    input.issueTypeId !== undefined || input.type !== undefined
      ? await resolveIssueType(tx, {
          projectId: issue.projectId,
          issueTypeId: input.issueTypeId,
          type: input.type ?? (input.issueTypeId === undefined ? issue.type : undefined),
        })
      : null;
  const finalType = resolvedType?.baseType ?? issue.type;
  const finalParentId = input.parentId === undefined ? issue.parentId : input.parentId;

  if (resolvedType !== null || input.parentId !== undefined) {
    const parent =
      finalParentId === null
        ? null
        : await ensureParent(tx, issue.projectId, finalParentId, finalType);

    if (finalParentId !== null) {
      await assertNoParentCycle(tx, issue.id, finalParentId);
      validateHierarchy(finalType, parent?.type ?? null);
    } else {
      validateHierarchy(finalType, null);
    }
  }

  if (input.body) {
    validateDoc(input.body);
  }

  if (input.title !== undefined && !input.title.trim()) {
    throw new AppError("BAD_REQUEST", "Issue title is required", { reason: "TITLE_REQUIRED" });
  }

  const nextStartDate = input.startDate === undefined ? issue.startDate : input.startDate;
  const nextDueDate = input.dueDate === undefined ? issue.dueDate : input.dueDate;
  if (nextStartDate && nextDueDate && nextDueDate < nextStartDate) {
    throw new AppError("BAD_REQUEST", "Due date cannot be before start date", {
      reason: "DUE_BEFORE_START",
    });
  }

  const labelIds =
    input.labelIds === undefined
      ? undefined
      : await ensureLabels(tx, issue.projectId, input.labelIds);
  const fieldValues =
    input.fieldValues && input.fieldValues.length > 0
      ? await validateIssueFieldValues(tx, {
          projectId: issue.projectId,
          values: input.fieldValues,
          mode: "update",
        })
      : [];

  const now = new Date();
  const changed: string[] = [];
  const updates: Record<string, unknown> = {
    updatedAt: now,
    version: sql`${issues.version} + 1`,
  };

  const assign = <K extends keyof UpdateIssueInput>(key: K, column: string, value: unknown) => {
    if (value !== undefined) {
      updates[column] = value;
      changed.push(key);
    }
  };

  assign("title", "title", input.title?.trim());
  assign("body", "body", input.body);

  if (input.body !== undefined || input.bodyText !== undefined) {
    const bodyText =
      input.bodyText ?? (input.body !== null && input.body ? toPlainText(input.body) : "");
    updates.bodyText = bodyText;
    updates.searchBody = tokenizeForSearch(bodyText);
    changed.push("bodyText");
  }

  if (input.title !== undefined) {
    updates.searchTitle = tokenizeForSearch(input.title.trim());
  }
  if (resolvedType !== null) {
    assign("type", "type", resolvedType.baseType);
    assign("issueTypeId", "issueTypeId", resolvedType.id);
  }
  if (input.assigneeId !== undefined) {
    const assigneeId = await ensureAssignee(tx, issue.projectId, input.assigneeId);
    assign("assigneeId", "assigneeId", assigneeId);
  }
  assign("priority", "priority", input.priority);
  assign(
    "estimate",
    "estimate",
    input.estimate === undefined
      ? undefined
      : input.estimate === null
        ? null
        : String(input.estimate),
  );
  assign(
    "remainingEstimate",
    "remainingEstimate",
    input.remainingEstimate === undefined
      ? undefined
      : input.remainingEstimate === null
        ? null
        : String(input.remainingEstimate),
  );
  assign("startDate", "startDate", input.startDate);
  assign("dueDate", "dueDate", input.dueDate);
  assign("parentId", "parentId", input.parentId);
  if (input.sprintId !== undefined) {
    const sprint = await ensureSprint(tx, issue.projectId, input.sprintId);
    assign("sprintId", "sprintId", sprint?.id ?? null);
  }
  if (input.componentId !== undefined) {
    const component = await ensureComponent(tx, issue.projectId, input.componentId);
    assign("componentId", "componentId", component?.id ?? null);
  }
  if (input.fixVersionId !== undefined) {
    const version = await ensureVersion(tx, issue.projectId, input.fixVersionId);
    assign("fixVersionId", "fixVersionId", version?.id ?? null);
  }
  if (input.affectsVersionId !== undefined) {
    const version = await ensureVersion(tx, issue.projectId, input.affectsVersionId);
    assign("affectsVersionId", "affectsVersionId", version?.id ?? null);
  }
  if (input.securityLevelId !== undefined) {
    if (!can(context.access, "set_issue_security")) {
      throw new AppError("FORBIDDEN", "You cannot set issue security");
    }
    if (input.securityLevelId) {
      const [level] = await tx
        .select({ id: issueSecurityLevels.id })
        .from(issueSecurityLevels)
        .where(
          and(
            eq(issueSecurityLevels.id, input.securityLevelId),
            eq(issueSecurityLevels.projectId, issue.projectId),
          ),
        )
        .limit(1);
      if (!level) {
        throw new AppError("BAD_REQUEST", "Security level not found", {
          reason: "SECURITY_LEVEL_NOT_FOUND",
        });
      }
    }
    assign("securityLevelId", "securityLevelId", input.securityLevelId);
  }

  const [updated] = await tx
    .update(issues)
    .set(updates)
    .where(and(eq(issues.id, issue.id), eq(issues.version, input.version)))
    .returning({ version: issues.version, updatedAt: issues.updatedAt });

  if (!updated) {
    throw new AppError("CONFLICT", "Someone else changed this issue", {
      reason: "VERSION_CONFLICT",
    });
  }

  if (input.body !== undefined) {
    await syncEntityLinks(tx, {
      sourceType: "issue",
      sourceId: issue.id,
      doc: input.body as JSONContent | null,
    });
  }

  if (labelIds !== undefined) {
    await tx.delete(issueLabels).where(eq(issueLabels.issueId, issue.id));

    if (labelIds.length > 0) {
      await tx
        .insert(issueLabels)
        .values(labelIds.map((labelId) => ({ issueId: issue.id, labelId })));
    }

    changed.push("labelIds");
  }

  await applyIssueFieldValues(tx, {
    issueId: issue.id,
    projectId: issue.projectId,
    actorId: input.actorId,
    values: fieldValues,
    writeEvents: true,
  });
  if (fieldValues.length > 0) {
    changed.push("fieldValues");
  }

  if (fieldValues.length > 0 || input.body !== undefined) {
    const bodyText =
      typeof updates.bodyText === "string" ? updates.bodyText : (input.bodyText ?? issue.bodyText);
    const customText = await issueCustomSearchText(tx, issue.id);
    await tx
      .update(issues)
      .set({ searchBody: tokenizeForSearch([bodyText, customText].filter(Boolean).join(" ")) })
      .where(eq(issues.id, issue.id));
  }

  if (changed.length > 0) {
    await writeIssueEvent(tx, {
      issueId: issue.id,
      actorId: input.actorId,
      type: "issue_updated",
      payload: { fields: changed },
    });
    await publishProjectEvent(tx, {
      projectId: issue.projectId,
      type: "issue.updated",
      issueId: issue.id,
      actorId: input.actorId,
    });

    if (
      input.assigneeId !== undefined &&
      input.assigneeId !== issue.assigneeId &&
      input.assigneeId
    ) {
      await ensureWatcher(tx, issue.id, input.assigneeId);
      await notifyUser(tx, {
        userId: input.assigneeId,
        actorId: input.actorId,
        issueId: issue.id,
        type: "issue_assigned",
        payload: { key: null, title: issue.title },
      });
    }

    if (changed.some((field) => ["priority", "dueDate", "startDate"].includes(field))) {
      await notifyIssueWatchers(tx, {
        issueId: issue.id,
        actorId: input.actorId,
        type: "issue_updated",
        payload: { fields: changed },
      });
    }
  }

  return updated;
}

export async function moveIssue(
  tx: Transaction,
  input: {
    issueId: string;
    toStatusId: string;
    actorId: string;
    instanceAdmin: boolean;
    prevIssueId?: string | null;
    nextIssueId?: string | null;
    hasComment?: boolean;
  },
): Promise<{ statusId: string; rank: string; version: number }> {
  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const currentIssue = issue;
  const projectId = currentIssue.projectId;

  const projectContext = await requireProject(
    tx,
    {
      projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "move_content",
  );

  await assertIssueVisible(tx, {
    issueId: currentIssue.id,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
    context: projectContext.access,
  });

  if (input.toStatusId !== currentIssue.statusId) {
    await transitionIssue(tx, {
      issueId: currentIssue.id,
      toStatusId: input.toStatusId,
      actorId: input.actorId,
      hasComment: input.hasComment,
    });
    await runIssueAutomation(tx, {
      projectId,
      actorId: input.actorId,
      issueId: currentIssue.id,
      trigger: "issue_status_changed",
      issueKey: formatIssueKey(projectContext.project.key, currentIssue.number),
      issueTitle: currentIssue.title,
    });
  }

  async function neighbours() {
    if (!input.prevIssueId && !input.nextIssueId) {
      return { prev: null, next: null };
    }

    const rows = await tx
      .select({ id: issues.id, rank: issues.rank })
      .from(issues)
      .where(
        and(
          eq(issues.projectId, projectId),
          isNull(issues.deletedAt),
          or(
            input.prevIssueId ? eq(issues.id, input.prevIssueId) : undefined,
            input.nextIssueId ? eq(issues.id, input.nextIssueId) : undefined,
          ),
        ),
      );

    const map = new Map(rows.map((row) => [row.id, row.rank]));
    return {
      prev: input.prevIssueId ? (map.get(input.prevIssueId) ?? null) : null,
      next: input.nextIssueId ? (map.get(input.nextIssueId) ?? null) : null,
    };
  }

  let pair = await neighbours();
  let rank: string;

  try {
    rank = generateKeyBetween(pair.prev, pair.next);
  } catch (error) {
    if (!isAppError(error) && !(error instanceof Error)) {
      throw error;
    }

    await rebalanceRanks(tx, projectId);
    pair = await neighbours();
    rank = generateKeyBetween(pair.prev, pair.next);
  }

  const [updated] = await tx
    .update(issues)
    .set({
      rank,
      updatedAt: new Date(),
      version: sql`${issues.version} + 1`,
    })
    .where(eq(issues.id, currentIssue.id))
    .returning({ statusId: issues.statusId, rank: issues.rank, version: issues.version });

  if (!updated) {
    throw new AppError("CONFLICT", "The issue changed while you were moving it");
  }

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "issue_moved",
    payload: {
      toStatusId: input.toStatusId,
      prevIssueId: input.prevIssueId ?? null,
      nextIssueId: input.nextIssueId ?? null,
      rank: updated.rank,
    },
  });
  await publishProjectEvent(tx, {
    projectId: currentIssue.projectId,
    type: "issue.moved",
    issueId: issue.id,
    actorId: input.actorId,
  });

  return updated;
}

async function issueDescendantIds(tx: Transaction, rootId: string): Promise<string[]> {
  const ids = [rootId];
  let frontier = [rootId];

  while (frontier.length > 0) {
    const rows = await tx
      .select({ id: issues.id })
      .from(issues)
      .where(and(inArray(issues.parentId, frontier), isNull(issues.deletedAt)));
    frontier = rows.map((row) => row.id).filter((id) => !ids.includes(id));
    ids.push(...frontier);
  }

  return ids;
}

export async function softDeleteIssue(
  tx: Transaction,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  await requireProject(
    tx,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "delete_content",
  );

  const ids = await issueDescendantIds(tx, issue.id);
  const now = new Date();

  await tx
    .update(issues)
    .set({ deletedAt: now, updatedAt: now, version: sql`${issues.version} + 1` })
    .where(inArray(issues.id, ids));

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "issue_deleted",
    payload: { key: null, descendants: ids.length - 1 },
  });
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.deleted",
    issueId: issue.id,
    actorId: input.actorId,
  });
}

export type IssueListItem = {
  id: string;
  key: string;
  number: number;
  type: IssueType;
  title: string;
  status: { id: string; name: string; category: StatusCategory; color: string | null };
  assignee: { id: string; name: string; email: string } | null;
  priority: IssuePriority;
  estimate: string | null;
  dueDate: string | null;
  updatedAt: Date;
  version: number;
  sprintId: string | null;
  parent: { id: string; key: string; title: string } | null;
  rank: string;
  labels: Array<{ id: string; name: string; color: string | null }>;
  fieldValues: Array<{ field: IssueListField; value: unknown }>;
};

export type IssueListCursor =
  | { kind: "updated"; updatedAt: Date; id: string }
  | { kind: "rank"; rank: string; id: string };

export type ListIssuesInput = {
  projectId: string;
  actorId: string;
  instanceAdmin: boolean;
  query?: string;
  limit?: number;
  cursor?: IssueListCursor | null;
  order?: "updated" | "rank";
  sort?: "updated" | "created" | "key" | "priority" | "due" | "title" | "status";
  direction?: "asc" | "desc";
};

function orderByFor(
  sort: "updated" | "created" | "key" | "priority" | "due" | "title" | "status",
  direction: "asc" | "desc",
  byRank: boolean,
) {
  if (byRank) {
    return [sql`${issues.rank} asc`, sql`${issues.id} asc`];
  }

  const dir = sql.raw(direction);
  const priority = sql`case lower(${issues.priority}::text)
    when 'lowest' then 0
    when 'low' then 1
    when 'medium' then 2
    when 'high' then 3
    when 'highest' then 4
    else -1
  end`;

  switch (sort) {
    case "key":
      return [sql`${issues.number} ${dir}`, sql`${issues.id} asc`];
    case "priority":
      return [sql`${priority} ${dir}`, sql`${issues.id} asc`];
    case "due":
      return [sql`${issues.dueDate} ${dir} nulls last`, sql`${issues.id} asc`];
    case "title":
      return [sql`lower(${issues.title}) ${dir}`, sql`${issues.id} asc`];
    case "status":
      return [sql`${statuses.position} ${dir}`, sql`${issues.id} asc`];
    case "created":
      return [sql`${issues.createdAt} ${dir}`, sql`${issues.id} ${dir}`];
    default:
      return [sql`${issues.updatedAt} ${dir}`, sql`${issues.id} ${dir}`];
  }
}

export function isOpenIssue(issue: { status: { category: string } }): boolean {
  return issue.status.category !== "done";
}

export async function listIssues(
  db: Database,
  input: ListIssuesInput,
): Promise<{ items: IssueListItem[]; nextCursor: IssueListCursor | null }> {
  const context = await requireProject(
    db,
    {
      projectId: input.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  const limit = Math.min(Math.max(input.limit ?? 50, 1), 100);
  let parsed: ReturnType<typeof parseQuery> = { terms: [] };

  if (input.query) {
    try {
      parsed = parseQuery(input.query);
    } catch (error) {
      if (error instanceof QueryParseError) {
        throw new AppError("BAD_REQUEST", error.message, {
          reason: "QUERY_PARSE",
          details: { position: error.position, length: error.length, code: error.code },
        });
      }

      throw error;
    }
  }
  const filter = buildIssueFilter(parsed, {
    projectId: context.project.id,
    projectKey: context.project.key,
    actorId: input.actorId,
  });

  const conditions: SQL[] = [eq(issues.projectId, context.project.id), isNull(issues.deletedAt)];
  const securityCondition = issueSecurityCondition(context.access, input.actorId);
  if (securityCondition) {
    conditions.push(securityCondition);
  }
  if (filter) {
    conditions.push(filter);
  }
  const sort = parsed.orderBy?.field ?? input.sort ?? "updated";
  const direction = parsed.orderBy?.direction ?? input.direction ?? "desc";
  const byRank = input.order === "rank";
  const rankCursor = byRank && input.cursor?.kind === "rank" ? input.cursor : null;
  const updatedCursor =
    !byRank && sort === "updated" && direction === "desc" && input.cursor?.kind === "updated"
      ? input.cursor
      : null;

  if (rankCursor) {
    conditions.push(sql`(${issues.rank}, ${issues.id}) > (${rankCursor.rank}, ${rankCursor.id})`);
  } else if (updatedCursor) {
    conditions.push(
      sql`(${issues.updatedAt}, ${issues.id}) < (${updatedCursor.updatedAt}, ${updatedCursor.id})`,
    );
  }

  const assignee = alias(users, "assignee");
  const parentIssue = alias(issues, "parent_issue");
  const rows = await db
    .select({
      id: issues.id,
      number: issues.number,
      type: issues.type,
      title: issues.title,
      statusId: statuses.id,
      statusName: statuses.name,
      statusCategory: statuses.category,
      statusColor: statuses.color,
      assigneeId: assignee.id,
      assigneeName: assignee.name,
      assigneeEmail: assignee.email,
      priority: issues.priority,
      estimate: issues.estimate,
      dueDate: issues.dueDate,
      updatedAt: issues.updatedAt,
      version: issues.version,
      sprintId: issues.sprintId,
      parentId: parentIssue.id,
      parentNumber: parentIssue.number,
      parentTitle: parentIssue.title,
      rank: issues.rank,
    })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .leftJoin(assignee, eq(issues.assigneeId, assignee.id))
    .leftJoin(parentIssue, eq(issues.parentId, parentIssue.id))
    .where(and(...conditions))
    .orderBy(...orderByFor(sort, direction, input.order === "rank"))
    .limit(limit + 1);

  const page = rows.slice(0, limit);
  const ids = page.map((row) => row.id);
  const labelRows =
    ids.length > 0
      ? await db
          .select({
            issueId: issueLabels.issueId,
            id: labels.id,
            name: labels.name,
            color: labels.color,
          })
          .from(issueLabels)
          .innerJoin(labels, eq(issueLabels.labelId, labels.id))
          .where(inArray(issueLabels.issueId, ids))
      : [];

  const labelsByIssue = new Map<
    string,
    Array<{ id: string; name: string; color: string | null }>
  >();
  for (const row of labelRows) {
    const list = labelsByIssue.get(row.issueId) ?? [];
    list.push({ id: row.id, name: row.name, color: row.color });
    labelsByIssue.set(row.issueId, list);
  }

  const fieldValuesByIssue = await listIssueFieldValuesForIssues(db, ids);

  const items = page.map((row) => ({
    id: row.id,
    key: formatIssueKey(context.project.key, row.number),
    number: row.number,
    type: row.type,
    title: row.title,
    status: {
      id: row.statusId,
      name: row.statusName,
      category: row.statusCategory,
      color: row.statusColor,
    },
    assignee: row.assigneeId
      ? { id: row.assigneeId, name: row.assigneeName ?? "", email: row.assigneeEmail ?? "" }
      : null,
    priority: row.priority,
    estimate: row.estimate,
    dueDate: row.dueDate,
    updatedAt: row.updatedAt,
    version: row.version,
    sprintId: row.sprintId,
    parent:
      row.parentId && row.parentNumber !== null && row.parentTitle
        ? {
            id: row.parentId,
            key: formatIssueKey(context.project.key, row.parentNumber),
            title: row.parentTitle,
          }
        : null,
    rank: row.rank,
    labels: labelsByIssue.get(row.id) ?? [],
    fieldValues: fieldValuesByIssue.get(row.id) ?? [],
  }));

  const last = page.at(-1);
  const hasMore = rows.length > limit && last !== undefined;
  const nextCursor: IssueListCursor | null =
    !hasMore || !last
      ? null
      : byRank
        ? { kind: "rank", rank: last.rank, id: last.id }
        : sort === "updated" && direction === "desc"
          ? { kind: "updated", updatedAt: last.updatedAt, id: last.id }
          : null;

  return { items, nextCursor };
}

export type TimelineIssue = {
  id: string;
  key: string;
  number: number;
  type: IssueType;
  title: string;
  status: { id: string; name: string; category: StatusCategory };
  parentId: string | null;
  startDate: string | null;
  dueDate: string | null;
  assignee: { id: string; name: string; email: string } | null;
  updatedAt: Date;
  version: number;
};

/**
 * All non-deleted issues of a project with the date fields the Gantt needs, in issue-number
 * order. Includes issues without dates so the client can group them under "Unscheduled".
 */
export async function listTimelineIssues(
  db: Database,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
  },
): Promise<TimelineIssue[]> {
  const context = await requireProject(
    db,
    {
      projectId: input.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  const assignee = alias(users, "assignee");
  const parentIssue = alias(issues, "parent_issue");
  const rows = await db
    .select({
      id: issues.id,
      number: issues.number,
      type: issues.type,
      title: issues.title,
      statusId: statuses.id,
      statusName: statuses.name,
      statusCategory: statuses.category,
      assigneeId: assignee.id,
      assigneeName: assignee.name,
      assigneeEmail: assignee.email,
      parentId: issues.parentId,
      startDate: issues.startDate,
      dueDate: issues.dueDate,
      updatedAt: issues.updatedAt,
      version: issues.version,
    })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .leftJoin(assignee, eq(issues.assigneeId, assignee.id))
    .where(and(eq(issues.projectId, context.project.id), isNull(issues.deletedAt)))
    .orderBy(issues.number);

  return rows.map((row) => ({
    id: row.id,
    key: formatIssueKey(context.project.key, row.number),
    number: row.number,
    type: row.type,
    title: row.title,
    status: { id: row.statusId, name: row.statusName, category: row.statusCategory },
    parentId: row.parentId,
    startDate: row.startDate,
    dueDate: row.dueDate,
    assignee: row.assigneeId
      ? { id: row.assigneeId, name: row.assigneeName ?? "", email: row.assigneeEmail ?? "" }
      : null,
    updatedAt: row.updatedAt,
    version: row.version,
  }));
}

export type ProjectBlocksLink = {
  id: string;
  sourceId: string;
  targetId: string;
};

/**
 * The "blocks" links whose two endpoints are both non-deleted issues of the project, for the
 * timeline dependency arrows. The source is the blocker, the target is the blocked issue.
 */
export async function listProjectBlocksLinks(
  db: Database,
  input: {
    projectId: string;
    actorId: string;
    instanceAdmin: boolean;
  },
): Promise<ProjectBlocksLink[]> {
  const context = await requireProject(
    db,
    {
      projectId: input.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  const targetIssue = alias(issues, "targetIssue");

  const rows = await db
    .select({
      id: issueLinks.id,
      sourceId: issueLinks.sourceIssueId,
      targetId: issueLinks.targetIssueId,
    })
    .from(issueLinks)
    .innerJoin(issues, eq(issueLinks.sourceIssueId, issues.id))
    .innerJoin(targetIssue, eq(issueLinks.targetIssueId, targetIssue.id))
    .where(
      and(
        eq(issueLinks.type, "blocks"),
        eq(issues.projectId, context.project.id),
        isNull(issues.deletedAt),
        eq(targetIssue.projectId, context.project.id),
        isNull(targetIssue.deletedAt),
      ),
    );

  return rows;
}

export type IssueDetail = {
  id: string;
  key: string;
  number: number;
  project: { id: string; key: string; name: string };
  type: IssueType;
  issueType: {
    id: string;
    key: string;
    name: string;
    baseType: IssueType;
    icon: string;
    color: string | null;
  };
  title: string;
  body: Record<string, unknown> | null;
  bodyText: string;
  status: { id: string; name: string; category: StatusCategory; color: string | null };
  assignee: { id: string; name: string; email: string } | null;
  reporter: { id: string; name: string; email: string } | null;
  priority: IssuePriority;
  estimate: string | null;
  remainingEstimate: string | null;
  startDate: string | null;
  dueDate: string | null;
  parent: { id: string; key: string; title: string } | null;
  sprintId: string | null;
  component: { id: string; name: string } | null;
  fixVersion: { id: string; name: string } | null;
  affectsVersion: { id: string; name: string } | null;
  securityLevel: { id: string; name: string } | null;
  canSetSecurity: boolean;
  resolvedAt: Date | null;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  labels: Array<{ id: string; name: string; color: string | null }>;
  fieldValues: Array<{ field: ProjectField; value: unknown }>;
  links: IssueLinkSummary[];
  children: IssueDetailChild[];
};

export type IssueDetailChild = {
  id: string;
  key: string;
  number: number;
  title: string;
  type: IssueType;
  status: { name: string; category: StatusCategory };
};

export type IssueLinkSummary = {
  id: string;
  type: "blocks" | "relates" | "duplicates";
  direction: "outgoing" | "incoming";
  issue: { id: string; key: string; title: string; status: string };
};

export async function getIssueDetail(
  db: Database,
  input: {
    issueId?: string;
    issueKey?: string;
    actorId: string;
    instanceAdmin: boolean;
  },
): Promise<IssueDetail> {
  let issueId = input.issueId;

  if (!issueId && input.issueKey) {
    const parsed = parseIssueKey(input.issueKey);
    if (!parsed) {
      throw new AppError("NOT_FOUND", "Issue not found");
    }

    const [project] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.key, parsed.projectKey))
      .limit(1);

    if (!project) {
      throw new AppError("NOT_FOUND", "Issue not found");
    }

    const [row] = await db
      .select({ id: issues.id })
      .from(issues)
      .where(
        and(
          eq(issues.projectId, project.id),
          eq(issues.number, parsed.number),
          isNull(issues.deletedAt),
        ),
      )
      .limit(1);

    issueId = row?.id;
  }

  if (!issueId) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const [issue] = await db
    .select()
    .from(issues)
    .where(and(eq(issues.id, issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const context = await requireProject(
    db,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  await assertIssueVisible(db, {
    issueId: issue.id,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
    context: context.access,
  });

  const [status] = await db.select().from(statuses).where(eq(statuses.id, issue.statusId)).limit(1);

  if (!status) {
    throw new AppError("INTERNAL", "Issue points at a missing status");
  }

  const [issueType] = await db
    .select()
    .from(projectIssueTypes)
    .where(eq(projectIssueTypes.id, issue.issueTypeId))
    .limit(1);

  if (!issueType) {
    throw new AppError("INTERNAL", "Issue points at a missing issue type");
  }

  const fieldValues = await listIssueFieldValues(db, issue.id);

  const [assigneeRow] = issue.assigneeId
    ? await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, issue.assigneeId))
        .limit(1)
    : [];

  const [reporterRow] = issue.reporterId
    ? await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(eq(users.id, issue.reporterId))
        .limit(1)
    : [];

  const [componentRow] = issue.componentId
    ? await db
        .select({ id: components.id, name: components.name })
        .from(components)
        .where(eq(components.id, issue.componentId))
        .limit(1)
    : [];

  const [fixVersionRow] = issue.fixVersionId
    ? await db
        .select({ id: projectVersions.id, name: projectVersions.name })
        .from(projectVersions)
        .where(eq(projectVersions.id, issue.fixVersionId))
        .limit(1)
    : [];

  const [affectsVersionRow] = issue.affectsVersionId
    ? await db
        .select({ id: projectVersions.id, name: projectVersions.name })
        .from(projectVersions)
        .where(eq(projectVersions.id, issue.affectsVersionId))
        .limit(1)
    : [];

  const [securityLevelRow] = issue.securityLevelId
    ? await db
        .select({ id: issueSecurityLevels.id, name: issueSecurityLevels.name })
        .from(issueSecurityLevels)
        .where(eq(issueSecurityLevels.id, issue.securityLevelId))
        .limit(1)
    : [];

  const labelRows = await db
    .select({ id: labels.id, name: labels.name, color: labels.color })
    .from(issueLabels)
    .innerJoin(labels, eq(issueLabels.labelId, labels.id))
    .where(eq(issueLabels.issueId, issue.id));

  let parent: IssueDetail["parent"] = null;
  const securityCondition = issueSecurityCondition(context.access, input.actorId);
  if (issue.parentId) {
    const [parentRow] = await db
      .select({ id: issues.id, number: issues.number, title: issues.title })
      .from(issues)
      .where(and(eq(issues.id, issue.parentId), securityCondition ?? undefined))
      .limit(1);

    if (parentRow) {
      parent = {
        id: parentRow.id,
        key: formatIssueKey(context.project.key, parentRow.number),
        title: parentRow.title,
      };
    }
  }

  const childRows = await db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      type: issues.type,
      statusName: statuses.name,
      statusCategory: statuses.category,
    })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .where(
      and(eq(issues.parentId, issue.id), isNull(issues.deletedAt), securityCondition ?? undefined),
    )
    .orderBy(issues.number);

  return {
    id: issue.id,
    key: formatIssueKey(context.project.key, issue.number),
    number: issue.number,
    project: { id: context.project.id, key: context.project.key, name: context.project.name },
    type: issue.type,
    issueType: {
      id: issueType.id,
      key: issueType.key,
      name: issueType.name,
      baseType: issueType.baseType,
      icon: issueType.icon,
      color: issueType.color,
    },
    title: issue.title,
    body: issue.body,
    bodyText: issue.bodyText,
    status: {
      id: status.id,
      name: status.name,
      category: status.category,
      color: status.color,
    },
    assignee: assigneeRow ?? null,
    reporter: reporterRow ?? null,
    priority: issue.priority,
    estimate: issue.estimate,
    remainingEstimate: issue.remainingEstimate,
    startDate: issue.startDate,
    dueDate: issue.dueDate,
    parent,
    sprintId: issue.sprintId,
    component: componentRow ?? null,
    fixVersion: fixVersionRow ?? null,
    affectsVersion: affectsVersionRow ?? null,
    securityLevel: securityLevelRow ?? null,
    canSetSecurity: can(context.access, "set_issue_security"),
    resolvedAt: issue.resolvedAt,
    version: issue.version,
    createdAt: issue.createdAt,
    updatedAt: issue.updatedAt,
    labels: labelRows,
    fieldValues,
    links: await listIssueLinks(db, {
      issueId: issue.id,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    }),
    children: childRows.map((row) => ({
      id: row.id,
      key: formatIssueKey(context.project.key, row.number),
      number: row.number,
      title: row.title,
      type: row.type,
      status: { name: row.statusName, category: row.statusCategory },
    })),
  };
}

export async function listIssueLinks(
  db: Database,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<IssueLinkSummary[]> {
  const issueId = input.issueId;
  const rows = await db
    .select()
    .from(issueLinks)
    .where(or(eq(issueLinks.sourceIssueId, issueId), eq(issueLinks.targetIssueId, issueId)));

  const otherIds = rows.map((row) =>
    row.sourceIssueId === issueId ? row.targetIssueId : row.sourceIssueId,
  );

  if (otherIds.length === 0) {
    return [];
  }

  const otherIssues = await db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      projectId: issues.projectId,
      projectKey: projects.key,
      statusName: statuses.name,
    })
    .from(issues)
    .innerJoin(projects, eq(issues.projectId, projects.id))
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .where(and(inArray(issues.id, otherIds), isNull(issues.deletedAt)));

  const projectIds = [...new Set(otherIssues.map((row) => row.projectId))];
  const visibleProjects = new Set(
    (
      await Promise.all(
        projectIds.map(async (projectId) => {
          const context = await resolveProjectContext(db, {
            projectId,
            userId: input.actorId,
            instanceAdmin: input.instanceAdmin,
          });
          return context ? projectId : null;
        }),
      )
    ).filter((projectId): projectId is string => projectId !== null),
  );

  const issueMap = new Map(otherIssues.map((row) => [row.id, row]));

  return rows.flatMap((row) => {
    const otherId = row.sourceIssueId === issueId ? row.targetIssueId : row.sourceIssueId;
    const other = issueMap.get(otherId);
    if (!other || !visibleProjects.has(other.projectId)) {
      return [];
    }

    return [
      {
        id: row.id,
        type: row.type,
        direction: row.sourceIssueId === issueId ? ("outgoing" as const) : ("incoming" as const),
        issue: {
          id: other.id,
          key: formatIssueKey(other.projectKey, other.number),
          title: other.title,
          status: other.statusName,
        },
      },
    ];
  });
}

export async function addIssueLink(
  tx: Transaction,
  input: {
    sourceIssueId: string;
    targetIssueId: string;
    type: "blocks" | "relates" | "duplicates";
    actorId: string;
    instanceAdmin: boolean;
  },
): Promise<{ id: string }> {
  if (input.sourceIssueId === input.targetIssueId) {
    throw new AppError("BAD_REQUEST", "An issue cannot link to itself");
  }

  const [source] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.sourceIssueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!source) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  await requireProject(
    tx,
    {
      projectId: source.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "edit_content",
  );

  const [target] = await tx
    .select({ id: issues.id, projectId: issues.projectId })
    .from(issues)
    .where(and(eq(issues.id, input.targetIssueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!target) {
    throw new AppError("BAD_REQUEST", "Linked issue not found");
  }

  await requireProject(
    tx,
    {
      projectId: target.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  const id = newId();

  try {
    await tx.insert(issueLinks).values({
      id,
      sourceIssueId: input.sourceIssueId,
      targetIssueId: input.targetIssueId,
      type: input.type,
      createdBy: input.actorId,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError("CONFLICT", "That link already exists");
    }
    throw error;
  }

  await writeIssueEvent(tx, {
    issueId: input.sourceIssueId,
    actorId: input.actorId,
    type: "issue_link_added",
    payload: { targetIssueId: input.targetIssueId, linkType: input.type },
  });

  return { id };
}

export async function removeIssueLink(
  tx: Transaction,
  input: { linkId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  const [link] = await tx.select().from(issueLinks).where(eq(issueLinks.id, input.linkId)).limit(1);

  if (!link) {
    throw new AppError("NOT_FOUND", "Link not found");
  }

  const [source] = await tx.select().from(issues).where(eq(issues.id, link.sourceIssueId)).limit(1);

  if (!source) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  await requireProject(
    tx,
    {
      projectId: source.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "edit_content",
  );

  await tx.delete(issueLinks).where(eq(issueLinks.id, input.linkId));

  await writeIssueEvent(tx, {
    issueId: link.sourceIssueId,
    actorId: input.actorId,
    type: "issue_link_removed",
    payload: { targetIssueId: link.targetIssueId, linkType: link.type },
  });
}

export async function listIssueEvents(
  db: Database,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
) {
  const [issue] = await db
    .select({ projectId: issues.projectId })
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  await requireProject(
    db,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "view",
  );

  const actor = alias(users, "actor");
  return db
    .select({
      id: issueEvents.id,
      type: issueEvents.type,
      payload: issueEvents.payload,
      createdAt: issueEvents.createdAt,
      actorName: actor.name,
      actorEmail: actor.email,
    })
    .from(issueEvents)
    .leftJoin(actor, eq(issueEvents.actorId, actor.id))
    .where(eq(issueEvents.issueId, input.issueId))
    .orderBy(desc(issueEvents.createdAt))
    .limit(100);
}

export async function listProjectStatuses(db: Database, projectId: string) {
  return db
    .select()
    .from(statuses)
    .where(eq(statuses.projectId, projectId))
    .orderBy(statuses.position);
}

export async function listProjectLabels(db: Database, projectId: string) {
  return db.select().from(labels).where(eq(labels.projectId, projectId)).orderBy(labels.name);
}

export async function listProjectMembers(db: Database, projectId: string) {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: memberships.role,
    })
    .from(memberships)
    .innerJoin(users, eq(memberships.userId, users.id))
    .where(
      and(
        eq(memberships.resourceType, "project"),
        eq(memberships.resourceId, projectId),
        eq(users.status, "active"),
      ),
    )
    .orderBy(users.name);
}

export async function listProjectSprints(db: Database, projectId: string) {
  return db
    .select()
    .from(sprints)
    .where(eq(sprints.projectId, projectId))
    .orderBy(desc(sprints.startDate));
}

export async function transitionIssueInProject(
  tx: Transaction,
  input: {
    issueId: string;
    toStatusId: string;
    actorId: string;
    instanceAdmin: boolean;
    hasComment?: boolean;
  },
) {
  const [issue] = await tx
    .select({
      projectId: issues.projectId,
      title: issues.title,
      number: issues.number,
      statusId: issues.statusId,
    })
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Issue not found");
  }

  const context = await requireProject(
    tx,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "edit_content",
  );

  await assertIssueVisible(tx, {
    issueId: input.issueId,
    actorId: input.actorId,
    instanceAdmin: input.instanceAdmin,
    context: context.access,
  });

  const result = await transitionIssue(tx, {
    issueId: input.issueId,
    toStatusId: input.toStatusId,
    actorId: input.actorId,
    hasComment: input.hasComment,
  });

  if (input.toStatusId !== issue.statusId) {
    await runIssueAutomation(tx, {
      projectId: issue.projectId,
      actorId: input.actorId,
      issueId: input.issueId,
      trigger: "issue_status_changed",
      issueKey: formatIssueKey(context.project.key, issue.number),
      issueTitle: issue.title,
    });
  }

  return result;
}

export async function restoreIssue(
  tx: Transaction,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNotNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Deleted issue not found");
  }

  await requireProject(
    tx,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "restore",
  );

  await tx
    .update(issues)
    .set({ deletedAt: null, updatedAt: new Date(), version: sql`${issues.version} + 1` })
    .where(eq(issues.id, issue.id));

  await writeIssueEvent(tx, {
    issueId: issue.id,
    actorId: input.actorId,
    type: "issue_restored",
    payload: { number: issue.number },
  });
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.restored",
    issueId: issue.id,
    actorId: input.actorId,
  });
}

export async function listDeletedIssues(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
) {
  await requireProject(
    db,
    {
      projectId: input.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "restore",
  );

  return db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      type: issues.type,
      deletedAt: issues.deletedAt,
      statusName: statuses.name,
      statusCategory: statuses.category,
    })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .where(and(eq(issues.projectId, input.projectId), isNotNull(issues.deletedAt)))
    .orderBy(desc(issues.deletedAt))
    .limit(100);
}

export async function bulkUpdateIssues(
  tx: Transaction,
  input: {
    issueIds: string[];
    actorId: string;
    instanceAdmin: boolean;
    statusId?: string;
    assigneeId?: string | null;
    priority?: IssuePriority;
    sprintId?: string | null;
    delete?: boolean;
  },
): Promise<{ updated: number }> {
  const ids = [...new Set(input.issueIds)];

  if (ids.length === 0 || ids.length > 200) {
    throw new AppError("BAD_REQUEST", "Select between 1 and 200 issues", {
      reason: "BULK_SIZE",
    });
  }

  const rows = await tx
    .select({ id: issues.id, projectId: issues.projectId, version: issues.version })
    .from(issues)
    .where(and(inArray(issues.id, ids), isNull(issues.deletedAt)));

  if (rows.length !== ids.length) {
    throw new AppError("NOT_FOUND", "One or more issues were not found");
  }

  const projectIds = new Set(rows.map((row) => row.projectId));
  if (projectIds.size !== 1) {
    throw new AppError("BAD_REQUEST", "Bulk actions must stay within one project");
  }

  if (input.delete) {
    for (const row of rows) {
      await softDeleteIssue(tx, {
        issueId: row.id,
        actorId: input.actorId,
        instanceAdmin: input.instanceAdmin,
      });
    }
    return { updated: rows.length };
  }

  if (input.statusId) {
    for (const row of rows) {
      await transitionIssueInProject(tx, {
        issueId: row.id,
        toStatusId: input.statusId,
        actorId: input.actorId,
        instanceAdmin: input.instanceAdmin,
      });
    }
    return { updated: rows.length };
  }

  for (const row of rows) {
    await updateIssue(tx, {
      issueId: row.id,
      version: row.version,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
      ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.sprintId !== undefined ? { sprintId: input.sprintId } : {}),
    });
  }

  return { updated: rows.length };
}

export async function permanentlyDeleteIssue(
  tx: Transaction,
  input: { issueId: string; actorId: string; instanceAdmin: boolean },
): Promise<void> {
  const [issue] = await tx
    .select()
    .from(issues)
    .where(and(eq(issues.id, input.issueId), isNotNull(issues.deletedAt)))
    .limit(1);

  if (!issue) {
    throw new AppError("NOT_FOUND", "Deleted issue not found");
  }

  await requireProject(
    tx,
    {
      projectId: issue.projectId,
      actorId: input.actorId,
      instanceAdmin: input.instanceAdmin,
    },
    "permanent_delete",
  );

  const [activeChild] = await tx
    .select({ id: issues.id })
    .from(issues)
    .where(and(eq(issues.parentId, issue.id), isNull(issues.deletedAt)))
    .limit(1);

  if (activeChild) {
    throw new AppError("CONFLICT", "Delete child issues before permanently deleting this issue", {
      reason: "CHILD_ISSUES_ACTIVE",
    });
  }

  await tx.delete(issues).where(eq(issues.id, issue.id));
  await publishProjectEvent(tx, {
    projectId: issue.projectId,
    type: "issue.deleted",
    issueId: issue.id,
    actorId: input.actorId,
  });
}

export async function purgeDeletedIssues(
  tx: Transaction,
  input: { before: Date },
): Promise<number> {
  const rows = await tx
    .delete(issues)
    .where(
      and(
        isNotNull(issues.deletedAt),
        sql`${issues.deletedAt} < ${input.before.toISOString()}::timestamptz`,
        sql`not exists (
          select 1 from issues child
          where child.parent_id = ${issues.id}
            and (child.deleted_at is null or child.deleted_at >= ${input.before.toISOString()}::timestamptz)
        )`,
      ),
    )
    .returning({ id: issues.id });

  return rows.length;
}
