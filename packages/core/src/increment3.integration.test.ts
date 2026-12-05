import {
  createDatabase,
  type Database,
  issueEvents,
  issues,
  notifications,
  projectIssueTypes,
  type Sql,
  statuses,
  users,
} from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { can } from "./authz";
import {
  addGroupMember,
  addProjectRoleMember,
  addSecurityLevelMember,
  assignGroupRole,
  assignProjectGroupRole,
  createApiToken,
  createAutomationRule,
  createComment,
  createGroup,
  createProjectRole,
  createSavedFilter,
  createSecurityLevel,
  createSprint,
  createUnsubscribeToken,
  createWebhook,
  deleteAutomationRule,
  deleteBoardView,
  disableEmailNotifications,
  exportIssuesCsv,
  getCreatedResolvedReport,
  getIssueDetail,
  getNotificationPreferences,
  getPermissionScheme,
  getProjectReports,
  importIssuesCsv,
  isAppError,
  listApiTokens,
  listAuditEvents,
  listAutomationConditionOptions,
  listAutomationRules,
  listAutomationRuns,
  listBoardViews,
  listDueFilterSubscriptions,
  listIssues,
  listProjectGroupGrants,
  listProjects,
  listWebhookDeliveries,
  listWebhooks,
  markFilterSubscriptionSent,
  newId,
  parseCsv,
  previewAutomation,
  recordSprintSnapshot,
  removeProjectGroupRole,
  resolveApiToken,
  revokeApiToken,
  saveBoardView,
  search,
  setDefaultSecurityLevel,
  setFilterSubscription,
  transitionIssueInProject,
  updateAutomationRule,
  updateIssue,
  updatePermissionScheme,
  updateProjectBoard,
  updateSavedFilter,
  verifyUnsubscribeToken,
} from "./index";
import { createIssue } from "./issues";
import { addProjectMember, createProject, resolveProjectContext } from "./projects";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: Sql;

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:16-alpine")
    .withDatabase("app")
    .withUsername("app")
    .withPassword("app")
    .start();
  const databaseUrl = container.getConnectionUri();
  await runMigrations(databaseUrl);
  const connection = createDatabase(databaseUrl, { max: 5 });
  db = connection.db;
  sql = connection.sql;
}, 180_000);

afterAll(async () => {
  if (sql) await sql.end();
  if (container) await container.stop();
});

beforeEach(async () => {
  await sql`truncate table rate_limits, login_tokens, sessions, memberships, filter_subscriptions, saved_filters, worklogs, issue_field_values, issue_events, issues, project_fields, project_issue_types, project_events, sprint_daily_stats, sprints, transitions, statuses, projects, users cascade`;
});

async function createUser(email: string, isAdmin = false) {
  const [user] = await db
    .insert(users)
    .values({
      id: newId(),
      email,
      name: email.split("@")[0] ?? "Person",
      status: "active",
      isAdmin,
      isPlaceholder: false,
    })
    .returning();
  if (!user) throw new Error("Could not create user");
  return user;
}

async function fixture() {
  const admin = await createUser("admin@example.com");
  const editor = await createUser("editor@example.com");
  const outsider = await createUser("outsider@example.com");
  const created = await db.transaction((tx) =>
    createProject(tx, {
      name: "Increment three",
      key: "INC",
      access: "private",
      creatorId: admin.id,
    }),
  );
  await db.transaction((tx) =>
    addProjectMember(tx, {
      projectId: created.project.id,
      userId: editor.id,
      role: "editor",
      actorId: admin.id,
      instanceAdmin: false,
    }),
  );
  return { admin, editor, outsider, project: created.project };
}

async function captureError(callback: () => Promise<unknown>) {
  try {
    await callback();
  } catch (error) {
    if (!isAppError(error)) throw error;
    return error;
  }
  throw new Error("Expected the callback to throw");
}

describe("board configuration", () => {
  it("lets admins change swimlanes and blocks editors", async () => {
    const data = await fixture();
    const updated = await db.transaction((tx) =>
      updateProjectBoard(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        swimlane: "priority",
      }),
    );
    expect(updated.boardSwimlane).toBe("priority");

    const editorError = await captureError(() =>
      db.transaction((tx) =>
        updateProjectBoard(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          swimlane: "assignee",
        }),
      ),
    );
    expect(editorError.code).toBe("FORBIDDEN");

    const outsiderError = await captureError(() =>
      db.transaction((tx) =>
        updateProjectBoard(tx, {
          projectId: data.project.id,
          actorId: data.outsider.id,
          instanceAdmin: false,
          swimlane: "assignee",
        }),
      ),
    );
    expect(outsiderError.code).toBe("NOT_FOUND");
  });
});

describe("reports", () => {
  it("returns sprint summaries and burndown from snapshots", async () => {
    const data = await fixture();
    const sprint = await db.transaction((tx) =>
      createSprint(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Sprint 1",
      }),
    );
    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        type: "task",
        title: "Sprint issue",
        sprintId: sprint.id,
        estimate: 5,
      }),
    );
    await db.transaction((tx) => recordSprintSnapshot(tx, sprint.id, "2026-12-01"));

    const report = await getProjectReports(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    expect(report.summaries).toHaveLength(1);
    expect(report.summaries[0]?.scope).toBe(5);
    expect(report.burndown).toHaveLength(1);
    expect(report.burndown[0]?.remaining).toBe(5);

    const outsiderError = await captureError(() =>
      getProjectReports(db, {
        projectId: data.project.id,
        actorId: data.outsider.id,
        instanceAdmin: false,
      }),
    );
    expect(outsiderError.code).toBe("NOT_FOUND");
  });
});

describe("filter subscriptions", () => {
  it("creates a due daily subscription and marks it sent", async () => {
    const data = await fixture();
    const filter = await db.transaction((tx) =>
      createSavedFilter(tx, {
        ownerId: data.admin.id,
        projectId: data.project.id,
        name: "My work",
        query: "assignee:me",
      }),
    );
    if (!filter) {
      throw new Error("Could not create saved filter");
    }
    await db.transaction((tx) =>
      setFilterSubscription(tx, {
        filterId: filter.id,
        userId: data.admin.id,
        cadence: "daily",
        deliveryHour: 0,
      }),
    );

    const due = await listDueFilterSubscriptions(db, new Date());
    expect(due).toHaveLength(1);
    expect(due[0]?.filterName).toBe("My work");
    const first = due[0];
    if (!first) {
      throw new Error("Expected a due subscription");
    }

    await markFilterSubscriptionSent(db, first.subscriptionId, new Date());
    const after = await listDueFilterSubscriptions(db, new Date());
    expect(after).toHaveLength(0);

    const notOwner = await captureError(() =>
      db.transaction((tx) =>
        setFilterSubscription(tx, {
          filterId: filter.id,
          userId: data.editor.id,
          cadence: "weekly",
        }),
      ),
    );
    expect(notOwner.code).toBe("NOT_FOUND");
  });
});

describe("csv", () => {
  it("parses quoted cells and round-trips issues", async () => {
    const data = await fixture();
    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        type: "task",
        title: 'CSV "quoted", issue',
        bodyText: "Line one\nLine two",
        priority: "high",
      }),
    );

    const csv = await exportIssuesCsv(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    expect(csv).toContain('"CSV ""quoted"", issue"');
    expect(parseCsv(csv)[0]).toContain("Summary");

    const result = await db.transaction((tx) =>
      importIssuesCsv(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        csv,
      }),
    );
    expect(result.imported).toBe(1);
  });
});

describe("groups and api tokens", () => {
  it("grants project access through a group", async () => {
    const data = await fixture();
    const instanceAdmin = await createUser("root@example.com", true);

    const group = await db.transaction((tx) =>
      createGroup(tx, {
        actorId: instanceAdmin.id,
        instanceAdmin: true,
        name: "Contractors",
      }),
    );
    await db.transaction((tx) =>
      addGroupMember(tx, {
        actorId: instanceAdmin.id,
        instanceAdmin: true,
        groupId: group.id,
        email: data.outsider.email,
      }),
    );
    await db.transaction((tx) =>
      assignGroupRole(tx, {
        actorId: instanceAdmin.id,
        instanceAdmin: true,
        groupId: group.id,
        resourceType: "project",
        resourceId: data.project.id,
        role: "viewer",
      }),
    );

    const context = await resolveProjectContext(db, {
      projectId: data.project.id,
      userId: data.outsider.id,
      instanceAdmin: false,
    });
    expect(context?.access.groupRoles).toContain("viewer");
    expect(context ? can(context.access, "view") : false).toBe(true);

    const visible = await listProjects(db, {
      userId: data.outsider.id,
      isInstanceAdmin: false,
      includeStats: false,
    });
    expect(visible.some((project) => project.id === data.project.id)).toBe(true);

    const denied = await captureError(() =>
      db.transaction((tx) =>
        createGroup(tx, {
          actorId: data.admin.id,
          instanceAdmin: false,
          name: "Nope",
        }),
      ),
    );
    expect(denied.code).toBe("NOT_FOUND");
    const grants = await listProjectGroupGrants(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    const grant = grants.find((entry) => entry.groupId === group.id);
    if (!grant) {
      throw new Error("Expected a project group grant");
    }

    const deniedGrant = await captureError(() =>
      db.transaction((tx) =>
        assignProjectGroupRole(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          groupId: group.id,
          role: "admin",
        }),
      ),
    );
    expect(deniedGrant.code).toBe("FORBIDDEN");

    await db.transaction((tx) =>
      removeProjectGroupRole(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        grantId: grant.id,
      }),
    );
  });

  it("creates, resolves, lists, and revokes API tokens", async () => {
    const data = await fixture();
    const created = await db.transaction((tx) =>
      createApiToken(tx, { userId: data.admin.id, name: "CI" }),
    );
    expect(created.token.startsWith("vz_")).toBe(true);

    const resolved = await resolveApiToken(db, created.token);
    expect(resolved?.id).toBe(data.admin.id);
    expect(resolved?.email).toBe(data.admin.email);

    const tokens = await listApiTokens(db, data.admin.id);
    expect(tokens).toHaveLength(1);

    await db.transaction((tx) =>
      revokeApiToken(tx, { userId: data.admin.id, tokenId: created.id }),
    );
    expect(await resolveApiToken(db, created.token)).toBeNull();
  });

  it("signs and revokes unsubscribe links", async () => {
    const data = await fixture();
    const secret = "test-secret-0123456789abcdef0123456789";
    const token = createUnsubscribeToken(data.admin.id, secret);
    expect(verifyUnsubscribeToken(token, secret)).toBe(data.admin.id);
    expect(verifyUnsubscribeToken(`${token}x`, secret)).toBeNull();

    await db.transaction((tx) => disableEmailNotifications(tx, data.admin.id));
    const preferences = await getNotificationPreferences(db, data.admin.id);
    expect(Object.values(preferences).every((row) => row.email === "off")).toBe(true);
  });
});

describe("automation rules", () => {
  it("applies creation rules and requires project admin", async () => {
    const data = await fixture();
    const projectStatuses = await db
      .select()
      .from(statuses)
      .where(eq(statuses.projectId, data.project.id));
    const inProgress = projectStatuses.find((status) => status.name === "In Progress");
    const initial = projectStatuses.find((status) => status.isInitial);
    if (!inProgress || !initial) {
      throw new Error("Fixture is missing workflow statuses");
    }

    const types = await db
      .select()
      .from(projectIssueTypes)
      .where(eq(projectIssueTypes.projectId, data.project.id));
    const bug = types.find((type) => type.baseType === "bug");
    const task = types.find((type) => type.baseType === "task");
    if (!bug || !task) {
      throw new Error("Fixture is missing issue types");
    }

    const denied = await captureError(() =>
      db.transaction((tx) =>
        createAutomationRule(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          name: "Not allowed",
          assignToReporter: true,
        }),
      ),
    );
    expect(denied.code).toBe("FORBIDDEN");

    const rule = await db.transaction((tx) =>
      createAutomationRule(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Triage bugs",
        conditionIssueTypeId: bug.id,
        conditionPriority: "high",
        assignToReporter: true,
        setPriority: "low",
        setStatusId: inProgress.id,
        notifyUserId: data.editor.id,
      }),
    );

    const created = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Automated bug",
        issueTypeId: bug.id,
        type: "bug",
        priority: "high",
      }),
    );

    const deniedUpdate = await captureError(() =>
      db.transaction((tx) =>
        updateAutomationRule(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          ruleId: rule.id,
          enabled: false,
        }),
      ),
    );
    expect(deniedUpdate.code).toBe("FORBIDDEN");

    const deniedDelete = await captureError(() =>
      db.transaction((tx) =>
        deleteAutomationRule(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          ruleId: rule.id,
        }),
      ),
    );
    expect(deniedDelete.code).toBe("FORBIDDEN");

    const [row] = await db.select().from(issues).where(eq(issues.id, created.id));
    expect(row?.assigneeId).toBe(data.admin.id);
    expect(row?.priority).toBe("low");
    expect(row?.statusId).toBe(inProgress.id);

    const alerts = await db
      .select()
      .from(notifications)
      .where(eq(notifications.issueId, created.id));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.userId).toBe(data.editor.id);
    expect(alerts[0]?.type).toBe("automation_notified");

    const events = await db.select().from(issueEvents).where(eq(issueEvents.issueId, created.id));
    const createdEvent = events.find((event) => event.type === "issue_created");
    expect(createdEvent?.payload.status).toBe("In Progress");
    expect(createdEvent?.payload.automationRuleIds).toEqual([rule.id]);

    const unmatched = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Plain task",
        issueTypeId: task.id,
        type: "task",
        priority: "high",
      }),
    );
    const [plain] = await db.select().from(issues).where(eq(issues.id, unmatched.id));
    expect(plain?.assigneeId).toBeNull();
    expect(plain?.priority).toBe("high");
    expect(plain?.statusId).toBe(initial.id);

    const actor = {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    };
    expect(await listAutomationRules(db, actor)).toHaveLength(1);
    const disabled = await db.transaction((tx) =>
      updateAutomationRule(tx, { ...actor, ruleId: rule.id, enabled: false }),
    );
    expect(disabled.enabled).toBe(false);
    await db.transaction((tx) => deleteAutomationRule(tx, { ...actor, ruleId: rule.id }));
    expect(await listAutomationRules(db, actor)).toHaveLength(0);
  });
});

describe("automation depth", () => {
  it("runs comment and status triggers, previews, and records audit runs", async () => {
    const data = await fixture();
    const projectStatuses = await db
      .select()
      .from(statuses)
      .where(eq(statuses.projectId, data.project.id));
    const inProgress = projectStatuses.find((status) => status.name === "In Progress");
    if (!inProgress) {
      throw new Error("Fixture is missing the In Progress status");
    }

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Trigger target",
        type: "task",
        priority: "high",
      }),
    );

    const commentRule = await db.transaction((tx) =>
      createAutomationRule(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Comment high priority",
        trigger: "comment_added",
        conditions: { mode: "any", items: [{ type: "priority", priority: "high" }] },
        assignUserId: data.editor.id,
      }),
    );

    const preview = await previewAutomation(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
      issueId: issue.id,
      trigger: "comment_added",
    });
    expect(preview.rules.find((rule) => rule.ruleId === commentRule.id)?.matched).toBe(true);

    await db.transaction((tx) =>
      createComment(tx, {
        issueId: issue.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        bodyText: "Please take a look",
      }),
    );

    const [afterComment] = await db.select().from(issues).where(eq(issues.id, issue.id));
    expect(afterComment?.assigneeId).toBe(data.editor.id);

    const runsAfterComment = await listAutomationRuns(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    expect(runsAfterComment.some((run) => run.ruleName === "Comment high priority")).toBe(true);

    await db.transaction((tx) =>
      createAutomationRule(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Status rules",
        trigger: "issue_status_changed",
        conditions: {
          mode: "any",
          items: [
            { type: "priority", priority: "high" },
            { type: "status", statusId: inProgress.id },
          ],
        },
        assignToReporter: true,
        setPriority: "low",
        setStatusId: inProgress.id,
      }),
    );

    await db.transaction((tx) =>
      transitionIssueInProject(tx, {
        issueId: issue.id,
        toStatusId: inProgress.id,
        actorId: data.admin.id,
        instanceAdmin: false,
      }),
    );

    const [afterStatus] = await db.select().from(issues).where(eq(issues.id, issue.id));
    expect(afterStatus?.assigneeId).toBe(data.admin.id);
    expect(afterStatus?.priority).toBe("low");

    const options = await listAutomationConditionOptions(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    expect(options.fields).toEqual([]);
  });
});

describe("permission schemes and issue security", () => {
  it("overrides editor permissions and hides secured issues from non-members", async () => {
    const data = await fixture();
    const viewer = await createUser("viewer@example.com");
    await db.transaction((tx) =>
      addProjectMember(tx, {
        projectId: data.project.id,
        userId: viewer.id,
        role: "viewer",
        actorId: data.admin.id,
        instanceAdmin: false,
      }),
    );

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Restricted issue",
        type: "task",
      }),
    );

    const deniedScheme = await captureError(() =>
      db.transaction((tx) =>
        updatePermissionScheme(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          scheme: { comment: ["admin"] },
        }),
      ),
    );
    expect(deniedScheme.code).toBe("FORBIDDEN");

    await db.transaction((tx) =>
      updatePermissionScheme(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        scheme: { comment: ["admin"] },
      }),
    );
    expect(
      await getPermissionScheme(db, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
      }),
    ).toEqual({ comment: ["admin"] });

    const deniedComment = await captureError(() =>
      db.transaction((tx) =>
        createComment(tx, {
          issueId: issue.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          bodyText: "Blocked by the scheme",
        }),
      ),
    );
    expect(deniedComment.code).toBe("FORBIDDEN");

    await db.transaction((tx) =>
      updatePermissionScheme(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        scheme: { comment: ["editor", "admin"] },
      }),
    );
    await db.transaction((tx) =>
      createComment(tx, {
        issueId: issue.id,
        actorId: data.editor.id,
        instanceAdmin: false,
        bodyText: "Allowed by the scheme",
      }),
    );

    const level = await db.transaction((tx) =>
      createSecurityLevel(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Restricted",
      }),
    );
    await db.transaction((tx) =>
      addSecurityLevelMember(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        levelId: level.id,
        userId: data.editor.id,
      }),
    );
    await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: issue.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        version: 1,
        securityLevelId: level.id,
      }),
    );

    const hidden = await captureError(() =>
      getIssueDetail(db, {
        issueId: issue.id,
        actorId: viewer.id,
        instanceAdmin: false,
      }),
    );
    expect(hidden.code).toBe("NOT_FOUND");

    const visibleToMember = await getIssueDetail(db, {
      issueId: issue.id,
      actorId: data.editor.id,
      instanceAdmin: false,
    });
    expect(visibleToMember.securityLevel?.name).toBe("Restricted");

    const viewerList = await listIssues(db, {
      projectId: data.project.id,
      actorId: viewer.id,
      instanceAdmin: false,
    });
    expect(viewerList.items.some((entry) => entry.id === issue.id)).toBe(false);

    const viewerSearch = await search(db, {
      query: "Restricted",
      types: ["issue"],
      actorId: viewer.id,
      instanceAdmin: false,
    });
    expect(viewerSearch.items.some((entry) => entry.id === issue.id)).toBe(false);

    const deniedLevel = await captureError(() =>
      db.transaction((tx) =>
        createSecurityLevel(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          name: "Nope",
        }),
      ),
    );
    expect(deniedLevel.code).toBe("FORBIDDEN");
  });
});

describe("webhooks", () => {
  it("encrypts secrets and queues project events", async () => {
    const data = await fixture();
    const created = await db.transaction((tx) =>
      createWebhook(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "CI",
        url: "https://example.com/hooks/vectorize",
        events: ["issue.created", "issue.updated"],
        appSecret: "test-secret-0123456789abcdef0123456789",
      }),
    );
    expect(created.secret.startsWith("whsec_")).toBe(true);

    const actor = {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    };
    expect(await listWebhooks(db, actor)).toHaveLength(1);

    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Webhook issue",
        type: "task",
      }),
    );

    const deliveries = await listWebhookDeliveries(db, actor);
    expect(deliveries.some((delivery) => delivery.eventType === "issue.created")).toBe(true);

    const denied = await captureError(() =>
      db.transaction((tx) =>
        createWebhook(tx, {
          projectId: data.project.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          name: "Nope",
          url: "https://example.com/hooks/nope",
          events: ["issue.created"],
          appSecret: "test-secret-0123456789abcdef0123456789",
        }),
      ),
    );
    expect(denied.code).toBe("FORBIDDEN");
  });
});

describe("agile depth", () => {
  it("supports epic swimlanes, saved board views, and flow reports", async () => {
    const data = await fixture();
    const updated = await db.transaction((tx) =>
      updateProjectBoard(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        swimlane: "epic",
      }),
    );
    expect(updated.boardSwimlane).toBe("epic");

    const view = await db.transaction((tx) =>
      saveBoardView(tx, {
        projectId: data.project.id,
        userId: data.admin.id,
        instanceAdmin: false,
        name: "My view",
        swimlane: "epic",
        hiddenStatusIds: [],
      }),
    );
    expect(view?.name).toBe("My view");
    const views = await listBoardViews(db, {
      projectId: data.project.id,
      userId: data.admin.id,
      instanceAdmin: false,
    });
    expect(views.some((entry) => entry.id === view?.id)).toBe(true);

    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Flow issue",
        type: "task",
      }),
    );
    const flow = await getCreatedResolvedReport(db, {
      projectId: data.project.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    expect(flow).toHaveLength(30);
    expect(flow.reduce((total, point) => total + point.created, 0)).toBeGreaterThan(0);

    await db.transaction((tx) =>
      deleteBoardView(tx, {
        projectId: data.project.id,
        userId: data.admin.id,
        instanceAdmin: false,
        viewId: view?.id ?? "",
      }),
    );
    expect(
      await listBoardViews(db, {
        projectId: data.project.id,
        userId: data.admin.id,
        instanceAdmin: false,
      }),
    ).toHaveLength(0);
  });
});

describe("shared filter subscriptions", () => {
  it("lets a project member subscribe to a shared filter with a schedule", async () => {
    const data = await fixture();
    const filter = await db.transaction((tx) =>
      createSavedFilter(tx, {
        ownerId: data.admin.id,
        projectId: data.project.id,
        name: "Shared work",
        query: "assignee:me",
      }),
    );
    if (!filter) {
      throw new Error("Could not create saved filter");
    }
    await db.transaction((tx) =>
      updateSavedFilter(tx, {
        id: filter.id,
        ownerId: data.admin.id,
        shared: true,
      }),
    );
    const subscription = await db.transaction((tx) =>
      setFilterSubscription(tx, {
        filterId: filter.id,
        userId: data.editor.id,
        cadence: "weekly",
        deliveryHour: 0,
        deliveryWeekday: 0,
        instanceAdmin: false,
      }),
    );
    expect(subscription?.deliveryHour).toBe(0);
    expect(subscription?.deliveryWeekday).toBe(0);
  });
});

describe("custom roles and defaults", () => {
  it("grants extra permissions, audits role changes, and applies default security", async () => {
    const data = await fixture();
    const viewer = await createUser("viewer2@example.com");
    await db.transaction((tx) =>
      addProjectMember(tx, {
        projectId: data.project.id,
        userId: viewer.id,
        role: "viewer",
        actorId: data.admin.id,
        instanceAdmin: false,
      }),
    );

    const role = await db.transaction((tx) =>
      createProjectRole(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Board viewer",
        baseRole: "viewer",
        extraPermissions: ["manage_board"],
      }),
    );
    await db.transaction((tx) =>
      addProjectRoleMember(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        roleId: role.id,
        email: viewer.email,
      }),
    );

    const context = await resolveProjectContext(db, {
      projectId: data.project.id,
      userId: viewer.id,
      instanceAdmin: false,
    });
    expect(context ? can(context.access, "manage_board") : false).toBe(true);

    const audit = await listAuditEvents(db, { limit: 20 });
    expect(audit.some((event) => event.action === "role.created")).toBe(true);

    const level = await db.transaction((tx) =>
      createSecurityLevel(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        name: "Default restricted",
      }),
    );
    await db.transaction((tx) =>
      setDefaultSecurityLevel(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        levelId: level.id,
      }),
    );
    const created = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: data.project.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        title: "Default secured",
        type: "task",
      }),
    );
    const [row] = await db.select().from(issues).where(eq(issues.id, created.id));
    expect(row?.securityLevelId).toBe(level.id);
  });
});
