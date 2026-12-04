import {
  AppError,
  listProjectFields,
  type listProjectIssueTypes,
  listProjectLabels,
  listProjectMembers,
  type listProjectStatuses,
  listSecurityLevels,
} from "@app/core";
import type { Database, IssueType } from "@app/db";

export function findStatusByName(
  statuses: Awaited<ReturnType<typeof listProjectStatuses>>,
  name: string,
) {
  return statuses.find((status) => status.name.toLowerCase() === name.toLowerCase());
}

export function findIssueType(
  types: Awaited<ReturnType<typeof listProjectIssueTypes>>,
  input: { type?: IssueType; issueType?: string },
) {
  if (input.issueType) {
    const type = types.find(
      (candidate) =>
        candidate.key.toLowerCase() === input.issueType?.toLowerCase() ||
        candidate.name.toLowerCase() === input.issueType?.toLowerCase(),
    );
    if (!type) {
      throw new AppError("BAD_REQUEST", "Issue type not found", {
        reason: "ISSUE_TYPE_NOT_FOUND",
      });
    }
    return type;
  }
  if (input.type) {
    const type = types.find((candidate) => candidate.baseType === input.type);
    if (!type) {
      throw new AppError("BAD_REQUEST", "Issue type not found", {
        reason: "ISSUE_TYPE_NOT_FOUND",
      });
    }
    return type;
  }
  return types.find((candidate) => candidate.isDefault) ?? types[0];
}

export async function resolveAssigneeByEmail(
  db: Database,
  projectId: string,
  email: string | null | undefined,
): Promise<string | null> {
  if (!email) {
    return null;
  }
  const members = await listProjectMembers(db, projectId);
  const member = members.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
  if (!member) {
    throw new AppError("BAD_REQUEST", "Assignee is not a project member", {
      reason: "ASSIGNEE_NOT_FOUND",
    });
  }
  return member.id;
}

export async function resolveLabelsByName(
  db: Database,
  projectId: string,
  names: string[] | undefined,
): Promise<string[] | undefined> {
  if (names === undefined) {
    return undefined;
  }
  const labels = await listProjectLabels(db, projectId);
  const byName = new Map(labels.map((label) => [label.name.toLowerCase(), label.id]));
  return names.map((name) => {
    const id = byName.get(name.toLowerCase());
    if (!id) {
      throw new AppError("BAD_REQUEST", `Unknown label: ${name}`, {
        reason: "LABEL_NOT_FOUND",
      });
    }
    return id;
  });
}

export async function resolveSecurityLevelByName(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
  name: string | null | undefined,
): Promise<string | null | undefined> {
  if (name === undefined || name === null) {
    return name;
  }
  const levels = await listSecurityLevels(db, input);
  const level = levels.find((candidate) => candidate.name.toLowerCase() === name.toLowerCase());
  if (!level) {
    throw new AppError("BAD_REQUEST", "Security level not found", {
      reason: "SECURITY_LEVEL_NOT_FOUND",
    });
  }
  return level.id;
}

export async function resolveFieldValues(
  db: Database,
  projectId: string,
  fields: Record<string, unknown> | undefined,
): Promise<Array<{ fieldId: string; value: unknown }> | undefined> {
  if (fields === undefined) {
    return undefined;
  }
  const projectFields = await listProjectFields(db, projectId, { includeArchived: false });
  const byKey = new Map(projectFields.map((field) => [field.key, field]));
  return Object.entries(fields).map(([key, value]) => {
    const field = byKey.get(key);
    if (!field) {
      throw new AppError("BAD_REQUEST", `Unknown field: ${key}`, {
        reason: "FIELD_NOT_FOUND",
      });
    }
    return { fieldId: field.id, value };
  });
}
