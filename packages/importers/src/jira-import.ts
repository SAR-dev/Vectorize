import {
  addIssueLink,
  createAttachment,
  createComponent,
  createImportRun,
  createIssue,
  createLabel,
  createProject,
  createVersion,
  deleteImportSecret,
  ensurePlaceholderUser,
  getAttachmentByExternalId,
  getProjectByKey,
  getUserByEmail,
  listProjectIssueTypes,
  listProjectLabels,
  listProjectStatuses,
  newId,
  publishImportEvent,
  recordImportItem,
  saveImportSecret,
  transitionIssueInProject,
  updateImportRun,
  updateIssue,
} from "@app/core";
import {
  comments,
  components as componentsTable,
  type Database,
  issueKeyAliases,
  issues,
  projects,
  projectVersions,
  sprints as sprintsTable,
} from "@app/db";
import { adfToDoc, docFromText, toPlainText } from "@app/editor";
import { type LocalStorage, sha256 } from "@app/storage";
import { and, eq } from "drizzle-orm";
import type { JiraIssue, JiraIssueType, JiraSource, JiraStatus } from "./jira";

export type JiraImportInput = {
  source: JiraSource;
  projectKey: string;
  baseUrl: string;
  ownerId: string;
  targetProjectId?: string;
  targetProjectKey?: string;
  credentials?: { email: string; token: string } | null;
  appSecret?: string;
  storage?: LocalStorage;
  includeAttachments?: boolean;
  signal?: AbortSignal;
};

export type JiraImportResult = {
  runId: string;
  projectId: string;
  projectKey: string;
  issues: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  comments: number;
  attachments: number;
  links: number;
  warnings: string[];
};

type Counters = {
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  comments: number;
  attachments: number;
  links: number;
  warnings: string[];
};

const SOURCE = "jira_cloud";

function priorityFor(name: string | undefined) {
  const value = name?.toLowerCase() ?? "";
  if (value.includes("highest") || value.includes("blocker")) return "highest" as const;
  if (value.includes("high") || value.includes("critical")) return "high" as const;
  if (value.includes("lowest") || value.includes("trivial")) return "lowest" as const;
  if (value.includes("low") || value.includes("minor")) return "low" as const;
  return "medium" as const;
}

function issueTypeBase(type: JiraIssueType): "epic" | "story" | "task" | "bug" | "subtask" {
  const name = type.name.toLowerCase();
  if (type.subtask || name.includes("sub-task") || name.includes("subtask")) return "subtask";
  if ((type.hierarchyLevel ?? 0) === 1 || name === "epic" || name.includes("epic")) return "epic";
  if (name.includes("bug") || name.includes("defect")) return "bug";
  if (name.includes("story")) return "story";
  return "task";
}

function adfDoc(value: unknown) {
  if (value && typeof value === "object") {
    return adfToDoc(value);
  }
  return docFromText("");
}

function sprintField(value: unknown): Array<{ id?: string; name?: string }> {
  if (Array.isArray(value)) {
    return value.filter(
      (entry): entry is { id?: string; name?: string } =>
        typeof entry === "object" && entry !== null,
    );
  }
  if (value && typeof value === "object") {
    return [value as { id?: string; name?: string }];
  }
  return [];
}

export async function executeJiraImport(
  db: Database,
  input: JiraImportInput,
): Promise<JiraImportResult> {
  const run = await db.transaction((tx) =>
    createImportRun(tx, {
      source: SOURCE,
      dryRun: false,
      config: {
        baseUrl: input.baseUrl,
        projectKey: input.projectKey,
        targetProjectId: input.targetProjectId ?? null,
        targetProjectKey: input.targetProjectKey ?? null,
      },
      startedBy: input.ownerId,
    }),
  );

  if (input.credentials) {
    const appSecret = input.appSecret;
    if (!appSecret) {
      throw new Error("APP_SECRET is required to store import credentials");
    }
    await db.transaction((tx) =>
      saveImportSecret(tx, {
        runId: run.id,
        plaintext: JSON.stringify(input.credentials),
        appSecret,
      }),
    );
  }

  await db.transaction(async (tx) => {
    await updateImportRun(tx, {
      runId: run.id,
      status: "running",
      startedAt: new Date(),
    });
    await publishImportEvent(tx, {
      type: "import",
      runId: run.id,
      status: "running",
      phase: "mapping",
      processed: 0,
      total: 0,
      errors: 0,
    });
  });

  const counters: Counters = {
    created: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
    comments: 0,
    attachments: 0,
    links: 0,
    warnings: [],
  };

  try {
    const [jiraProject, jiraStatuses, jiraTypes] = await Promise.all([
      input.source.project(input.projectKey, { signal: input.signal }),
      input.source.statuses(input.projectKey, { signal: input.signal }),
      input.source.issueTypes(input.projectKey, { signal: input.signal }),
    ]);

    const target = await resolveTargetProject(db, input, jiraProject.key, jiraProject.name);
    const [projectStatuses, projectTypes, projectLabels] = await Promise.all([
      listProjectStatuses(db, target.id),
      listProjectIssueTypes(db, target.id),
      listProjectLabels(db, target.id),
    ]);

    const statusMap = mapStatuses(jiraStatuses, projectStatuses);
    const typeMap = new Map<string, (typeof projectTypes)[number]>();
    for (const type of jiraTypes) {
      const base = issueTypeBase(type);
      const match =
        projectTypes.find(
          (candidate) => candidate.name.toLowerCase() === type.name.toLowerCase(),
        ) ?? projectTypes.find((candidate) => candidate.baseType === base);
      if (match) typeMap.set(type.id, match);
    }

    const labelMap = new Map(projectLabels.map((label) => [label.name.toLowerCase(), label.id]));
    const sprintMap = await importSprints(db, input, target.id);
    const issueMap = new Map<string, { id: string; key: string }>();
    const issueParents = new Map<string, string>();

    const allIssues: JiraIssue[] = [];
    for await (const page of input.source.issues(input.projectKey, { signal: input.signal })) {
      allIssues.push(...page);
    }
    const issueKeys = new Set(allIssues.map((issue) => issue.key));
    const depthCache = new Map<string, number>();
    const depth = (issue: JiraIssue, seen = new Set<string>()): number => {
      const cached = depthCache.get(issue.key);
      if (cached !== undefined) return cached;
      const parentKey = issue.fields.parent?.key;
      if (!parentKey || !issueKeys.has(parentKey) || seen.has(issue.key)) {
        depthCache.set(issue.key, 0);
        return 0;
      }
      const parent = allIssues.find((candidate) => candidate.key === parentKey);
      seen.add(issue.key);
      const value = parent ? depth(parent, seen) + 1 : 0;
      depthCache.set(issue.key, value);
      return value;
    };
    allIssues.sort((left, right) => depth(left) - depth(right));

    let processed = 0;
    for (const issue of allIssues) {
      processed += 1;
      try {
        const outcome = await importIssue(db, {
          input,
          runId: run.id,
          target,
          jiraIssue: issue,
          statusMap,
          typeMap,
          labelMap,
          sprintMap,
          issueMap,
          issueParents,
          counters,
        });
        if (outcome === "created") counters.created += 1;
        else if (outcome === "updated") counters.updated += 1;
        else counters.skipped += 1;
      } catch (error) {
        counters.failed += 1;
        counters.warnings.push(
          `${issue.key}: ${error instanceof Error ? error.message : "import failed"}`,
        );
        await db.transaction((tx) =>
          recordImportItem(tx, {
            runId: run.id,
            kind: "issue",
            externalId: issue.id,
            outcome: "failed",
            message: error instanceof Error ? error.message : "import failed",
          }),
        );
      }
      if (processed % 25 === 0) {
        await db.transaction((tx) =>
          publishImportEvent(tx, {
            type: "import",
            runId: run.id,
            status: "running",
            phase: "issues",
            processed,
            total: allIssues.length,
            errors: counters.failed,
          }),
        );
      }
    }

    await applyParents(db, issueParents, issueMap);
    await importComments(db, input, run.id, issueMap, counters);
    await importLinks(db, input, issueMap, counters);
    if (input.storage && input.includeAttachments !== false) {
      await importAttachments(db, input, run.id, issueMap, counters);
    }

    const result: JiraImportResult = {
      runId: run.id,
      projectId: target.id,
      projectKey: target.key,
      issues: issueMap.size,
      created: counters.created,
      updated: counters.updated,
      skipped: counters.skipped,
      failed: counters.failed,
      comments: counters.comments,
      attachments: counters.attachments,
      links: counters.links,
      warnings: counters.warnings,
    };

    await db.transaction(async (tx) => {
      await updateImportRun(tx, {
        runId: run.id,
        status: counters.failed > 0 ? "failed" : "succeeded",
        stats: result,
        finishedAt: new Date(),
      });
      await publishImportEvent(tx, {
        type: "import",
        runId: run.id,
        status: counters.failed > 0 ? "failed" : "succeeded",
        phase: "complete",
        processed: issueMap.size,
        total: issueMap.size,
        errors: counters.failed,
      });
    });
    await db.transaction((tx) => deleteImportSecret(tx, run.id));
    return result;
  } catch (error) {
    await db.transaction(async (tx) => {
      await updateImportRun(tx, {
        runId: run.id,
        status: "failed",
        stats: { ...counters, error: error instanceof Error ? error.message : "unknown error" },
        finishedAt: new Date(),
      });
      await publishImportEvent(tx, {
        type: "import",
        runId: run.id,
        status: "failed",
        phase: "failed",
        processed: 0,
        total: 0,
        errors: 1,
      });
    });
    await db.transaction((tx) => deleteImportSecret(tx, run.id));
    throw error;
  }
}

async function resolveTargetProject(
  db: Database,
  input: JiraImportInput,
  jiraKey: string,
  jiraName: string,
) {
  if (input.targetProjectId) {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, input.targetProjectId))
      .limit(1);
    if (!project) throw new Error("Target project not found");
    return project;
  }
  if (input.targetProjectKey) {
    const project = await getProjectByKey(db, input.targetProjectKey);
    if (!project) throw new Error("Target project not found");
    return project;
  }
  const existing = await getProjectByKey(db, jiraKey);
  if (existing) return existing;

  const created = await db.transaction((tx) =>
    createProject(tx, {
      name: jiraName,
      key: jiraKey,
      access: "private",
      creatorId: input.ownerId,
      workflow: "simple",
    }),
  );
  return created.project;
}

function mapStatuses(
  jiraStatuses: JiraStatus[],
  targetStatuses: Awaited<ReturnType<typeof listProjectStatuses>>,
) {
  const map = new Map<string, (typeof targetStatuses)[number]>();
  for (const status of jiraStatuses) {
    const match =
      targetStatuses.find(
        (candidate) => candidate.name.toLowerCase() === status.name.toLowerCase(),
      ) ??
      targetStatuses.find((candidate) => candidate.category === status.category) ??
      targetStatuses.find((candidate) => candidate.isInitial) ??
      targetStatuses[0];
    if (match) map.set(status.id, match);
  }
  return map;
}

async function importSprints(
  db: Database,
  input: JiraImportInput,
  projectId: string,
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const existing = await db
    .select()
    .from(sprintsTable)
    .where(eq(sprintsTable.projectId, projectId));
  for (const sprint of existing) {
    map.set(sprint.name, sprint.id);
  }

  try {
    for await (const sprint of input.source.sprints(input.projectKey, { signal: input.signal })) {
      const externalId = String(sprint.id);
      const found = existing.find((candidate) => candidate.name === sprint.name);
      if (found) {
        map.set(externalId, found.id);
        continue;
      }
      const otherActive = existing.find((candidate) => candidate.state === "active");
      const state =
        sprint.state === "active" && !otherActive
          ? "active"
          : sprint.state === "closed"
            ? "closed"
            : "planned";
      const [created] = await db
        .insert(sprintsTable)
        .values({
          id: newId(),
          projectId,
          name: sprint.name,
          goal: sprint.goal ?? null,
          startDate: sprint.startDate?.slice(0, 10) ?? null,
          endDate: sprint.endDate?.slice(0, 10) ?? null,
          state,
          externalId,
        })
        .returning();
      if (created) {
        existing.push(created);
        map.set(externalId, created.id);
        map.set(created.name, created.id);
      }
    }
  } catch {
    // No Agile board: sprint fields remain unmapped.
  }
  return map;
}

async function importIssue(
  db: Database,
  input: {
    input: JiraImportInput;
    runId: string;
    target: { id: string; key: string; estimateUnit: string };
    jiraIssue: JiraIssue;
    statusMap: Map<string, { id: string }>;
    typeMap: Map<string, { id: string; baseType: string }>;
    labelMap: Map<string, string>;
    sprintMap: Map<string, string>;
    issueMap: Map<string, { id: string; key: string }>;
    issueParents: Map<string, string>;
    counters: Counters;
  },
): Promise<"created" | "updated" | "skipped"> {
  const issue = input.jiraIssue;
  const status = input.statusMap.get(issue.fields.status.id);
  if (!status) throw new Error(`No target status for ${issue.fields.status.name}`);
  const type = input.typeMap.get(issue.fields.issuetype.id);
  if (!type) throw new Error(`No target issue type for ${issue.fields.issuetype.name}`);

  const assignee = await resolveJiraUser(db, issue.fields.assignee);
  const reporter = await resolveJiraUser(db, issue.fields.reporter);
  const labelIds: string[] = [];
  for (const label of issue.fields.labels ?? []) {
    let id = input.labelMap.get(label.toLowerCase());
    if (!id) {
      try {
        const created = await db.transaction((tx) =>
          createLabel(tx, {
            projectId: input.target.id,
            actorId: input.input.ownerId,
            instanceAdmin: true,
            name: label,
          }),
        );
        id = created.id;
      } catch {
        continue;
      }
      input.labelMap.set(label.toLowerCase(), id);
    }
    labelIds.push(id);
  }

  const componentId = await ensureComponent(
    db,
    input.input,
    input.target.id,
    issue.fields.components?.[0]?.name,
  );
  const fixVersionId = await ensureVersion(
    db,
    input.input,
    input.target.id,
    issue.fields.fixVersions?.[0]?.name,
  );
  const affectsVersionId = await ensureVersion(
    db,
    input.input,
    input.target.id,
    issue.fields.versions?.[0]?.name,
  );
  const sprintId = sprintField(issue.fields.customfield_10020)
    .map((entry) => (entry.id ? input.sprintMap.get(String(entry.id)) : undefined))
    .find(Boolean);
  const doc = adfDoc(issue.fields.description);
  const bodyText = toPlainText(doc);
  const estimateSeconds = issue.fields.timeoriginalestimate ?? issue.fields.timeestimate ?? null;
  const estimate =
    input.target.estimateUnit === "hours" && estimateSeconds
      ? String(Math.round((estimateSeconds / 3600) * 100) / 100)
      : null;

  const parentLocal = issue.fields.parent?.key ? input.issueMap.get(issue.fields.parent.key) : null;

  const existing = await db
    .select()
    .from(issues)
    .where(and(eq(issues.externalSource, SOURCE), eq(issues.externalId, issue.id)))
    .limit(1);

  const externalUpdatedAt = issue.fields.updated ? new Date(issue.fields.updated) : null;

  if (existing[0]) {
    const row = existing[0];
    if (
      externalUpdatedAt &&
      row.externalUpdatedAt &&
      externalUpdatedAt.getTime() <= row.externalUpdatedAt.getTime()
    ) {
      input.issueMap.set(issue.key, { id: row.id, key: `${input.target.key}-${row.number}` });
      await db.transaction((tx) =>
        recordImportItem(tx, {
          runId: input.runId,
          kind: "issue",
          externalId: issue.id,
          internalId: row.id,
          outcome: "skipped",
        }),
      );
      return "skipped";
    }

    await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: row.id,
        actorId: input.input.ownerId,
        instanceAdmin: true,
        version: row.version,
        title: issue.fields.summary,
        body: doc,
        bodyText,
        type: type.baseType as "epic" | "story" | "task" | "bug" | "subtask",
        issueTypeId: type.id,
        priority: priorityFor(issue.fields.priority?.name),
        estimate,
        startDate: null,
        dueDate: issue.fields.duedate ?? null,
        parentId: parentLocal?.id ?? null,
        labelIds,
        sprintId: sprintId ?? null,
        componentId,
        fixVersionId,
        affectsVersionId,
      }),
    );
    if (row.statusId !== status.id) {
      try {
        await db.transaction((tx) =>
          transitionIssueInProject(tx, {
            issueId: row.id,
            toStatusId: status.id,
            actorId: input.input.ownerId,
            instanceAdmin: true,
          }),
        );
      } catch {
        await db.update(issues).set({ statusId: status.id }).where(eq(issues.id, row.id));
      }
    }
    await db.transaction((tx) =>
      tx
        .update(issues)
        .set({
          externalUpdatedAt,
          externalUrl: `${input.input.baseUrl.replace(/\/+$/, "")}/browse/${issue.key}`,
          reporterId: reporter?.id ?? input.input.ownerId,
          assigneeId: assignee?.id ?? null,
          resolvedAt:
            (status as { category?: string }).category === "done"
              ? (externalUpdatedAt ?? new Date())
              : null,
        })
        .where(eq(issues.id, row.id)),
    );
    input.issueMap.set(issue.key, { id: row.id, key: `${input.target.key}-${row.number}` });
    if (issue.fields.parent?.key) input.issueParents.set(row.id, issue.fields.parent.key);
    await db.transaction((tx) =>
      recordImportItem(tx, {
        runId: input.runId,
        kind: "issue",
        externalId: issue.id,
        internalId: row.id,
        outcome: "updated",
      }),
    );
    return "updated";
  }

  const created = await db.transaction((tx) =>
    createIssue(tx, {
      projectId: input.target.id,
      actorId: input.input.ownerId,
      instanceAdmin: true,
      type: type.baseType as "epic" | "story" | "task" | "bug" | "subtask",
      issueTypeId: type.id,
      title: issue.fields.summary,
      body: doc,
      bodyText,
      statusId: status.id,
      assigneeId: null,
      priority: priorityFor(issue.fields.priority?.name),
      estimate,
      dueDate: issue.fields.duedate ?? null,
      parentId: parentLocal?.id ?? null,
      labelIds,
      sprintId: sprintId ?? null,
      componentId,
      fixVersionId,
      affectsVersionId,
    }),
  );

  const createdAt = issue.fields.created ? new Date(issue.fields.created) : new Date();
  await db.transaction((tx) =>
    tx
      .update(issues)
      .set({
        externalSource: SOURCE,
        externalId: issue.id,
        externalUrl: `${input.input.baseUrl.replace(/\/+$/, "")}/browse/${issue.key}`,
        externalUpdatedAt,
        reporterId: reporter?.id ?? input.input.ownerId,
        assigneeId: assignee?.id ?? null,
        createdAt,
        resolvedAt:
          (status as { category?: string }).category === "done"
            ? (externalUpdatedAt ?? createdAt)
            : null,
      })
      .where(eq(issues.id, created.id)),
  );
  input.issueMap.set(issue.key, { id: created.id, key: created.key });
  if (issue.fields.parent?.key) input.issueParents.set(created.id, issue.fields.parent.key);

  if (issue.key !== created.key) {
    await db
      .insert(issueKeyAliases)
      .values({ projectId: input.target.id, key: issue.key, issueId: created.id })
      .onConflictDoNothing();
  }

  await db.transaction((tx) =>
    recordImportItem(tx, {
      runId: input.runId,
      kind: "issue",
      externalId: issue.id,
      internalId: created.id,
      outcome: "created",
    }),
  );
  return "created";
}

async function resolveJiraUser(
  db: Database,
  user: { accountId?: string; displayName?: string; emailAddress?: string } | null | undefined,
) {
  if (!user?.accountId) return null;
  if (user.emailAddress) {
    const existing = await getUserByEmail(db, user.emailAddress);
    if (existing) return existing;
  }
  return db.transaction((tx) =>
    ensurePlaceholderUser(tx, {
      source: "jira",
      externalId: user.accountId ?? "unknown",
      name: user.displayName ?? null,
    }),
  );
}

async function ensureComponent(
  db: Database,
  input: JiraImportInput,
  projectId: string,
  name: string | undefined,
) {
  if (!name) return null;
  const [existing] = await db
    .select()
    .from(componentsTable)
    .where(and(eq(componentsTable.projectId, projectId), eq(componentsTable.name, name)))
    .limit(1);
  if (existing) return existing.id;
  try {
    const created = await db.transaction((tx) =>
      createComponent(tx, {
        projectId,
        actorId: input.ownerId,
        instanceAdmin: true,
        name,
      }),
    );
    return created?.id ?? null;
  } catch {
    return null;
  }
}

async function ensureVersion(
  db: Database,
  input: JiraImportInput,
  projectId: string,
  name: string | undefined,
) {
  if (!name) return null;
  const [existing] = await db
    .select()
    .from(projectVersions)
    .where(and(eq(projectVersions.projectId, projectId), eq(projectVersions.name, name)))
    .limit(1);
  if (existing) return existing.id;
  try {
    const created = await db.transaction((tx) =>
      createVersion(tx, {
        projectId,
        actorId: input.ownerId,
        instanceAdmin: true,
        name,
      }),
    );
    return created?.id ?? null;
  } catch {
    return null;
  }
}

async function applyParents(
  db: Database,
  parents: Map<string, string>,
  issueMap: Map<string, { id: string; key: string }>,
) {
  for (const [issueId, parentKey] of parents) {
    const parent = issueMap.get(parentKey);
    if (!parent) continue;
    await db.update(issues).set({ parentId: parent.id }).where(eq(issues.id, issueId));
  }
}

async function importComments(
  db: Database,
  input: JiraImportInput,
  runId: string,
  issueMap: Map<string, { id: string; key: string }>,
  counters: Counters,
) {
  for (const [jiraKey, local] of issueMap) {
    const existingRows = await db
      .select({ externalId: comments.externalId })
      .from(comments)
      .where(and(eq(comments.issueId, local.id), eq(comments.externalSource, SOURCE)));
    const existing = new Set(existingRows.map((row) => row.externalId));

    try {
      for await (const page of input.source.comments(jiraKey, { signal: input.signal })) {
        for (const comment of page) {
          if (existing.has(comment.id)) continue;
          const author = await resolveJiraUser(db, comment.author);
          const doc = adfDoc(comment.body);
          const createdAt = comment.created ? new Date(comment.created) : new Date();
          const [created] = await db
            .insert(comments)
            .values({
              id: newId(),
              issueId: local.id,
              authorId: author?.id ?? input.ownerId,
              body: doc,
              bodyText: toPlainText(doc),
              createdAt,
              updatedAt: comment.updated ? new Date(comment.updated) : createdAt,
              externalSource: SOURCE,
              externalId: comment.id,
            })
            .onConflictDoNothing()
            .returning({ id: comments.id });
          if (created) {
            counters.comments += 1;
            await db.transaction((tx) =>
              recordImportItem(tx, {
                runId,
                kind: "comment",
                externalId: comment.id,
                internalId: created.id,
                outcome: "created",
              }),
            );
          }
        }
      }
    } catch (error) {
      counters.warnings.push(
        `${jiraKey} comments: ${error instanceof Error ? error.message : "failed"}`,
      );
    }
  }
}

async function importLinks(
  db: Database,
  input: JiraImportInput,
  issueMap: Map<string, { id: string; key: string }>,
  counters: Counters,
) {
  for await (const page of input.source.issues(input.projectKey, { signal: input.signal })) {
    for (const issue of page) {
      const local = issueMap.get(issue.key);
      if (!local) continue;
      for (const link of issue.fields.issuelinks ?? []) {
        const outward = link.outwardIssue;
        const inward = link.inwardIssue;
        const other = outward ?? inward;
        if (!other) continue;
        const target = issueMap.get(other.key);
        if (!target) continue;
        const typeName = link.type.name.toLowerCase();
        const type = typeName.includes("block")
          ? "blocks"
          : typeName.includes("duplicate")
            ? "duplicates"
            : "relates";
        const sourceId = type === "blocks" && inward && !outward ? target.id : local.id;
        const targetId = type === "blocks" && inward && !outward ? local.id : target.id;
        try {
          await db.transaction((tx) =>
            addIssueLink(tx, {
              sourceIssueId: sourceId,
              targetIssueId: targetId,
              type,
              actorId: input.ownerId,
              instanceAdmin: true,
            }),
          );
          counters.links += 1;
        } catch {
          // Duplicate or invalid links are skipped; issue import remains valid.
        }
      }
    }
  }
}

async function importAttachments(
  db: Database,
  input: JiraImportInput,
  runId: string,
  issueMap: Map<string, { id: string; key: string }>,
  counters: Counters,
) {
  if (!input.storage) return;
  for await (const page of input.source.issues(input.projectKey, { signal: input.signal })) {
    for (const issue of page) {
      const local = issueMap.get(issue.key);
      if (!local) continue;
      for (const attachment of issue.fields.attachment ?? []) {
        const existing = await getAttachmentByExternalId(db, SOURCE, attachment.id);
        if (existing) continue;
        try {
          const downloaded = await input.source.downloadAttachment(attachment, {
            signal: input.signal,
          });
          const storageKey = await input.storage.store(downloaded.bytes);
          await db.transaction((tx) =>
            createAttachment(tx, {
              issueId: local.id,
              uploaderId: input.ownerId,
              filename: attachment.filename,
              mime: attachment.mimeType ?? downloaded.contentType,
              size: downloaded.bytes.byteLength,
              storageKey,
              sha256: sha256(downloaded.bytes),
              externalSource: SOURCE,
              externalId: attachment.id,
            }),
          );
          counters.attachments += 1;
          await db.transaction((tx) =>
            recordImportItem(tx, {
              runId,
              kind: "attachment",
              externalId: attachment.id,
              internalId: local.id,
              outcome: "created",
            }),
          );
        } catch (error) {
          counters.warnings.push(
            `${issue.key} attachment ${attachment.filename}: ${
              error instanceof Error ? error.message : "failed"
            }`,
          );
        }
      }
    }
  }
}
