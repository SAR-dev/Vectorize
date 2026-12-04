import { createDatabase, type Database, type Sql, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createSavedFilter,
  createSprint,
  exportIssuesCsv,
  getProjectReports,
  importIssuesCsv,
  isAppError,
  listDueFilterSubscriptions,
  markFilterSubscriptionSent,
  newId,
  parseCsv,
  recordSprintSnapshot,
  setFilterSubscription,
  updateProjectBoard,
} from "./index";
import { createIssue } from "./issues";
import { addProjectMember, createProject } from "./projects";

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

async function createUser(email: string) {
  const [user] = await db
    .insert(users)
    .values({
      id: newId(),
      email,
      name: email.split("@")[0] ?? "Person",
      status: "active",
      isAdmin: false,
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

    await markFilterSubscriptionSent(db, due[0]!.subscriptionId, new Date());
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
