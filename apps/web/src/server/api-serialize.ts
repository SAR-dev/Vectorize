import type { IssueDetail, listIssues } from "@app/core";

type IssueListItem = Awaited<ReturnType<typeof listIssues>>["items"][number];

export function serializeIssueSummary(issue: IssueListItem, origin: string) {
  return {
    id: issue.id,
    key: issue.key,
    summary: issue.title,
    type: issue.type,
    status: issue.status.name,
    statusCategory: issue.status.category,
    assignee: issue.assignee,
    priority: issue.priority,
    estimate: issue.estimate,
    dueDate: issue.dueDate,
    labels: issue.labels,
    updatedAt: issue.updatedAt.toISOString(),
    url: `${origin}/browse/${issue.key}`,
  };
}

export function serializeIssueDetail(detail: IssueDetail, origin: string) {
  return {
    id: detail.id,
    key: detail.key,
    summary: detail.title,
    description: detail.bodyText,
    project: detail.project,
    type: detail.type,
    issueType: detail.issueType,
    status: detail.status,
    assignee: detail.assignee,
    reporter: detail.reporter,
    priority: detail.priority,
    estimate: detail.estimate,
    remainingEstimate: detail.remainingEstimate,
    startDate: detail.startDate,
    dueDate: detail.dueDate,
    parent: detail.parent,
    labels: detail.labels,
    securityLevel: detail.securityLevel,
    fieldValues: detail.fieldValues.map((entry) => ({
      key: entry.field.key,
      name: entry.field.name,
      type: entry.field.type,
      value: entry.value,
    })),
    version: detail.version,
    createdAt: detail.createdAt.toISOString(),
    updatedAt: detail.updatedAt.toISOString(),
    url: `${origin}/browse/${detail.key}`,
  };
}
