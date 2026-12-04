import type { JiraIssueType, JiraProject, JiraSource, JiraStatus } from "./jira";

export type JiraDiscovery = {
  project: JiraProject;
  statuses: JiraStatus[];
  issueTypes: JiraIssueType[];
  sprints: Array<{ id: string; name: string; state: string }>;
  issueCount: number;
  attachmentCount: number;
  users: Array<{ accountId: string; name: string; email: string | null }>;
  labels: string[];
  components: string[];
  versions: string[];
  warnings: string[];
};

export async function discoverJira(
  source: JiraSource,
  input: { projectKey: string; signal?: AbortSignal },
): Promise<JiraDiscovery> {
  const [project, statuses, issueTypes] = await Promise.all([
    source.project(input.projectKey, { signal: input.signal }),
    source.statuses(input.projectKey, { signal: input.signal }),
    source.issueTypes(input.projectKey, { signal: input.signal }),
  ]);

  const sprints: JiraDiscovery["sprints"] = [];
  try {
    for await (const sprint of source.sprints(input.projectKey, { signal: input.signal })) {
      sprints.push({ id: String(sprint.id), name: sprint.name, state: sprint.state });
    }
  } catch {
    // Jira projects without an Agile board have no sprint surface.
  }

  const users = new Map<string, { accountId: string; name: string; email: string | null }>();
  const labels = new Set<string>();
  const components = new Set<string>();
  const versions = new Set<string>();
  const warnings = new Set<string>();
  let issueCount = 0;
  let attachmentCount = 0;
  let customFieldWarning = false;

  const addUser = (
    user: { accountId?: string; displayName?: string; emailAddress?: string } | null | undefined,
  ) => {
    if (!user?.accountId) return;
    users.set(user.accountId, {
      accountId: user.accountId,
      name: user.displayName ?? user.accountId,
      email: user.emailAddress ?? null,
    });
  };

  for await (const issues of source.issues(input.projectKey, { signal: input.signal })) {
    for (const issue of issues) {
      issueCount += 1;
      attachmentCount += issue.fields.attachment?.length ?? 0;
      addUser(issue.fields.assignee);
      addUser(issue.fields.reporter);
      for (const label of issue.fields.labels ?? []) labels.add(label);
      for (const component of issue.fields.components ?? []) components.add(component.name);
      for (const version of issue.fields.fixVersions ?? []) versions.add(version.name);
      for (const version of issue.fields.versions ?? []) versions.add(version.name);
      if (Object.keys(issue.fields).some((key) => key.startsWith("customfield_"))) {
        customFieldWarning = true;
      }
    }
  }

  if (customFieldWarning) {
    warnings.add(
      "Jira custom fields are not mapped in this increment; values are reported and skipped.",
    );
  }
  if (issueTypes.some((type) => type.name.toLowerCase().includes("sub-task") && !type.subtask)) {
    warnings.add("Sub-task hierarchy is inferred from the Jira issue-type name.");
  }

  return {
    project,
    statuses,
    issueTypes,
    sprints,
    issueCount,
    attachmentCount,
    users: [...users.values()],
    labels: [...labels].sort(),
    components: [...components].sort(),
    versions: [...versions].sort(),
    warnings: [...warnings],
  };
}
