import {
  type Database,
  type IssuePriority,
  type IssueType,
  issues,
  statuses,
  users,
} from "@app/db";
import { and, asc, eq, isNull } from "drizzle-orm";
import { assertCan } from "./authz";
import { AppError } from "./errors";
import {
  listIssueFieldValuesForIssues,
  listProjectFields,
  listProjectIssueTypes,
} from "./issue-types";
import { createIssue } from "./issues";
import { resolveProjectContext } from "./projects";
import type { Transaction } from "./transaction";

function escapeCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function row(cells: unknown[]): string {
  return cells.map(escapeCell).join(",");
}

export async function exportIssuesCsv(
  db: Database,
  input: { projectId: string; actorId: string; instanceAdmin: boolean },
): Promise<string> {
  const context = await resolveProjectContext(db, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "view");

  const rows = await db
    .select({
      id: issues.id,
      number: issues.number,
      title: issues.title,
      bodyText: issues.bodyText,
      type: issues.type,
      statusName: statuses.name,
      assigneeName: users.name,
      assigneeEmail: users.email,
      priority: issues.priority,
      estimate: issues.estimate,
      startDate: issues.startDate,
      dueDate: issues.dueDate,
      createdAt: issues.createdAt,
      updatedAt: issues.updatedAt,
    })
    .from(issues)
    .innerJoin(statuses, eq(issues.statusId, statuses.id))
    .leftJoin(users, eq(issues.assigneeId, users.id))
    .where(and(eq(issues.projectId, input.projectId), isNull(issues.deletedAt)))
    .orderBy(asc(issues.number));

  const fields = await listProjectFields(db, input.projectId, { includeArchived: true });
  const values = await listIssueFieldValuesForIssues(
    db,
    rows.map((issue) => issue.id),
  );

  const headers = [
    "Key",
    "Summary",
    "Description",
    "Type",
    "Status",
    "Assignee",
    "Assignee email",
    "Priority",
    "Estimate",
    "Start date",
    "Due date",
    "Created",
    "Updated",
    ...fields.map((field) => field.name),
  ];

  const lines = [row(headers)];
  for (const issue of rows) {
    const custom = new Map(
      (values.get(issue.id) ?? []).map((entry) => [entry.field.id, entry.value]),
    );
    lines.push(
      row([
        `${context.project.key}-${issue.number}`,
        issue.title,
        issue.bodyText,
        issue.type,
        issue.statusName,
        issue.assigneeName,
        issue.assigneeEmail,
        issue.priority,
        issue.estimate,
        issue.startDate,
        issue.dueDate,
        issue.createdAt.toISOString(),
        issue.updatedAt.toISOString(),
        ...fields.map((field) => {
          const value = custom.get(field.id);
          if (field.type === "select") {
            const options = (field.config as { options?: Array<{ id: string; label: string }> })
              .options;
            return options?.find((option) => option.id === value)?.label ?? value ?? "";
          }
          if (Array.isArray(value)) {
            return value.join("; ");
          }
          return value ?? "";
        }),
      ]),
    );
  }

  return lines.join("\n");
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (character !== "\r") {
      cell += character;
    }
  }

  if (cell || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((line) => line.some((value) => value.trim() !== ""));
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase();
}

export async function importIssuesCsv(
  tx: Transaction,
  input: { projectId: string; actorId: string; instanceAdmin: boolean; csv: string },
): Promise<{ imported: number; errors: Array<{ row: number; message: string }> }> {
  const context = await resolveProjectContext(tx, {
    projectId: input.projectId,
    userId: input.actorId,
    instanceAdmin: input.instanceAdmin,
  });
  if (!context) {
    throw new AppError("NOT_FOUND", "Project not found");
  }
  assertCan(context.access, "create_content");

  const parsed = parseCsv(input.csv);
  if (parsed.length < 2) {
    throw new AppError("BAD_REQUEST", "CSV must include a header and at least one row", {
      reason: "CSV_EMPTY",
    });
  }

  const headers = parsed[0]?.map(normalizeHeader) ?? [];
  const column = (...names: string[]) => {
    for (const name of names) {
      const index = headers.indexOf(name);
      if (index >= 0) {
        return index;
      }
    }
    return -1;
  };

  const summaryIndex = column("summary", "title");
  if (summaryIndex < 0) {
    throw new AppError("BAD_REQUEST", "CSV needs a Summary column", { reason: "CSV_SUMMARY" });
  }

  const descriptionIndex = column("description");
  const typeIndex = column("type");
  const statusIndex = column("status");
  const assigneeIndex = column("assignee email", "assignee");
  const priorityIndex = column("priority");
  const estimateIndex = column("estimate");
  const startIndex = column("start date", "start");
  const dueIndex = column("due date", "due");

  const [issueTypes, fields, statusRows] = await Promise.all([
    listProjectIssueTypes(tx, input.projectId, { includeArchived: true }),
    listProjectFields(tx, input.projectId, { includeArchived: true }),
    tx
      .select({ id: statuses.id, name: statuses.name })
      .from(statuses)
      .where(eq(statuses.projectId, input.projectId)),
  ]);

  const statusByName = new Map(statusRows.map((status) => [status.name.toLowerCase(), status.id]));
  const fieldByHeader = new Map<string, (typeof fields)[number]>();
  for (const field of fields.filter((row) => !row.archivedAt)) {
    fieldByHeader.set(normalizeHeader(field.name), field);
    fieldByHeader.set(normalizeHeader(field.key), field);
  }

  const members = await tx
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users);

  let imported = 0;
  const errors: Array<{ row: number; message: string }> = [];

  for (const [offset, line] of parsed.slice(1).entries()) {
    const row = offset + 2;
    const summary = line[summaryIndex]?.trim() ?? "";
    if (!summary) {
      errors.push({ row, message: "Summary is required" });
      continue;
    }

    const typeValue = typeIndex >= 0 ? (line[typeIndex]?.trim() ?? "") : "";
    const selectedType =
      issueTypes.find(
        (type) =>
          !type.archivedAt &&
          (type.key.toLowerCase() === typeValue.toLowerCase() ||
            type.name.toLowerCase() === typeValue.toLowerCase() ||
            type.baseType === typeValue.toLowerCase()),
      ) ??
      issueTypes.find((type) => type.isDefault && !type.archivedAt) ??
      issueTypes.find((type) => type.baseType === "task" && !type.archivedAt);

    if (!selectedType) {
      errors.push({ row, message: `Unknown issue type: ${typeValue || "(default)"}` });
      continue;
    }

    const statusValue = statusIndex >= 0 ? (line[statusIndex]?.trim() ?? "") : "";
    const statusId = statusValue ? statusByName.get(statusValue.toLowerCase()) : undefined;
    if (statusValue && !statusId) {
      errors.push({ row, message: `Unknown status: ${statusValue}` });
      continue;
    }

    const assigneeValue = assigneeIndex >= 0 ? (line[assigneeIndex]?.trim() ?? "") : "";
    const assignee =
      members.find(
        (member) =>
          member.email.toLowerCase() === assigneeValue.toLowerCase() ||
          (member.name ?? "").toLowerCase() === assigneeValue.toLowerCase(),
      ) ?? null;
    if (assigneeValue && !assignee) {
      errors.push({ row, message: `Unknown assignee: ${assigneeValue}` });
      continue;
    }

    const priorityValue = priorityIndex >= 0 ? (line[priorityIndex]?.trim() ?? "") : "";
    const priority = ["lowest", "low", "medium", "high", "highest"].includes(priorityValue)
      ? (priorityValue as IssuePriority)
      : "medium";

    const customValues: Array<{ fieldId: string; value: unknown }> = [];
    for (const [index, header] of headers.entries()) {
      const field = fieldByHeader.get(header);
      if (!field) {
        continue;
      }
      const raw = line[index]?.trim() ?? "";
      if (!raw) {
        continue;
      }

      if (field.type === "select") {
        const options = (field.config as { options?: Array<{ id: string; label: string }> })
          .options;
        const option = options?.find(
          (candidate) =>
            candidate.id === raw || candidate.label.toLowerCase() === raw.toLowerCase(),
        );
        if (option) {
          customValues.push({ fieldId: field.id, value: option.id });
        }
      } else if (field.type === "multi_select") {
        const options = (field.config as { options?: Array<{ id: string; label: string }> })
          .options;
        const values = raw
          .split(";")
          .map((part) => part.trim())
          .filter(Boolean)
          .map(
            (part) =>
              options?.find(
                (candidate) =>
                  candidate.id === part || candidate.label.toLowerCase() === part.toLowerCase(),
              )?.id,
          )
          .filter((value): value is string => Boolean(value));
        if (values.length > 0) {
          customValues.push({ fieldId: field.id, value: values });
        }
      } else if (field.type === "number") {
        const value = Number(raw);
        if (Number.isFinite(value)) {
          customValues.push({ fieldId: field.id, value });
        }
      } else if (field.type === "checkbox") {
        customValues.push({
          fieldId: field.id,
          value: ["true", "1", "yes"].includes(raw.toLowerCase()),
        });
      } else if (field.type === "user") {
        const member = members.find(
          (candidate) =>
            candidate.email.toLowerCase() === raw.toLowerCase() ||
            (candidate.name ?? "").toLowerCase() === raw.toLowerCase(),
        );
        if (member) {
          customValues.push({ fieldId: field.id, value: member.id });
        }
      } else {
        customValues.push({ fieldId: field.id, value: raw });
      }
    }

    try {
      await createIssue(tx, {
        projectId: input.projectId,
        actorId: input.actorId,
        instanceAdmin: input.instanceAdmin,
        type: selectedType.baseType as IssueType,
        issueTypeId: selectedType.id,
        title: summary,
        bodyText: descriptionIndex >= 0 ? (line[descriptionIndex]?.trim() ?? "") : "",
        body: null,
        statusId,
        assigneeId: assignee?.id ?? null,
        priority,
        estimate: estimateIndex >= 0 ? line[estimateIndex]?.trim() || null : null,
        startDate: startIndex >= 0 ? line[startIndex]?.trim() || null : null,
        dueDate: dueIndex >= 0 ? line[dueIndex]?.trim() || null : null,
        fieldValues: customValues,
      });
      imported += 1;
    } catch (error) {
      errors.push({
        row,
        message: error instanceof Error ? error.message : "Could not create the issue",
      });
    }
  }

  if (errors.length > 0) {
    throw new AppError("BAD_REQUEST", "CSV contains invalid rows", {
      reason: "CSV_ROWS_INVALID",
      details: { errors },
    });
  }

  return { imported, errors };
}
