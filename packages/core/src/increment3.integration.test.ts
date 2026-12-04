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
  assignGroupRole,
  createApiToken,
  createAutomationRule,
  createGroup,
  createSavedFilter,
  createSprint,
  createUnsubscribeToken,
  deleteAutomationRule,
  disableEmailNotifications,
  exportIssuesCsv,
  getNotificationPreferences,
  getProjectReports,
  importIssuesCsv,
  isAppError,
  listApiTokens,
  listAutomationRules,
  listDueFilterSubscriptions,
  listGroups,
  listProjects,
  markFilterSubscriptionSent,
  newId,
  parseCsv,
  recordSprintSnapshot,
  resolveApiToken,
  revokeApiToken,
  setFilterSubscription,
  updateAutomationRule,
  updateProjectBoard,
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
