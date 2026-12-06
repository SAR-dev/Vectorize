import type { useTranslations } from "next-intl";
import type { IssueRow, ProjectSprint } from "@/lib/issue-types";

export type Cursor =
  | { kind: "updated"; updatedAt: string; id: string }
  | { kind: "rank"; rank: string; id: string }
  | null;
export type SortKey = "updated" | "created" | "key" | "priority" | "due" | "title" | "status";
export type GroupKey = "none" | "status" | "assignee" | "priority" | "sprint";

export type Translator = ReturnType<typeof useTranslations<"issues">>;
export type CustomFieldsTranslator = ReturnType<typeof useTranslations<"customFields">>;

export type SavedFilter = {
  id: string;
  name: string;
  query: string;
  ownerId: string;
  shared: boolean;
};

export type ListFields = {
  assignee: boolean;
  priority: boolean;
  due: boolean;
  updated: boolean;
};

export const DELIVERY_HOURS = Array.from({ length: 24 }, (_, hour) => hour);
export const DELIVERY_WEEKDAYS = Array.from({ length: 7 }, (_, day) => day);

export function typeKey(type: IssueRow["type"]): string {
  return `type${type.charAt(0).toUpperCase()}${type.slice(1)}`;
}

export function priorityKey(priority: IssueRow["priority"]): string {
  return `priority${priority.charAt(0).toUpperCase()}${priority.slice(1)}`;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    new Date(value),
  );
}

export function formatDay(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    new Date(`${value}T00:00:00`),
  );
}

export function isOverdue(value: string | null): boolean {
  if (!value) {
    return false;
  }

  return new Date(`${value}T23:59:59`).getTime() < Date.now();
}

export function groupIssues(
  items: IssueRow[],
  groupBy: GroupKey,
  sprints: ProjectSprint[],
  t: Translator,
): Array<{ key: string; label: string; items: IssueRow[] }> {
  if (groupBy === "none") {
    return [];
  }

  const grouped = new Map<string, { key: string; label: string; items: IssueRow[] }>();

  for (const issue of items) {
    let key = "";
    let label = "";

    if (groupBy === "status") {
      key = issue.status.id;
      label = issue.status.name;
    } else if (groupBy === "assignee") {
      key = issue.assignee?.id ?? "none";
      label = issue.assignee?.name ?? t("unassigned");
    } else if (groupBy === "priority") {
      key = issue.priority;
      label = t(priorityKey(issue.priority));
    } else {
      key = issue.sprintId ?? "none";
      label = sprints.find((sprint) => sprint.id === issue.sprintId)?.name ?? t("none");
    }

    const group = grouped.get(key) ?? { key, label, items: [] };
    group.items.push(issue);
    grouped.set(key, group);
  }

  return [...grouped.values()];
}
