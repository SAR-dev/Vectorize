import { createDatabase, type Database, issueEvents, type Sql, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createWorklog,
  deleteWorklog,
  isAppError,
  listWorklogs,
  newId,
  updateWorklog,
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
  if (sql) {
    await sql.end();
  }
  if (container) {
    await container.stop();
  }
});

beforeEach(async () => {
  await sql`truncate table rate_limits, login_tokens, sessions, memberships, worklogs, issue_events, issues, project_fields, project_issue_types, project_events, transitions, statuses, projects, users cascade`;
});

async function createUser(email: string) {
  const [user] = await db
    .insert(users)
    .values({
      id: newId(),
      email,
      name: "Test Person",
      status: "active",
      isAdmin: false,
      isPlaceholder: false,
    })
    .returning();

  if (!user) {
    throw new Error("Could not create the test user");
  }
  return user;
}

async function fixture() {
  const admin = await createUser("admin@example.com");
  const editor = await createUser("editor@example.com");
  const viewer = await createUser("viewer@example.com");
  const outsider = await createUser("outsider@example.com");

  const created = await db.transaction((tx) =>
    createProject(tx, {
      name: "Time project",
      key: "TIME",
      access: "private",
      creatorId: admin.id,
    }),
  );

  await db.transaction(async (tx) => {
    await addProjectMember(tx, {
      projectId: created.project.id,
      userId: editor.id,
      role: "editor",
      actorId: admin.id,
      instanceAdmin: false,
    });
    await addProjectMember(tx, {
      projectId: created.project.id,
      userId: viewer.id,
      role: "viewer",
      actorId: admin.id,
      instanceAdmin: false,
    });
  });

  const issue = await db.transaction((tx) =>
    createIssue(tx, {
      projectId: created.project.id,
      actorId: admin.id,
      instanceAdmin: false,
      type: "task",
      title: "Time tracked issue",
    }),
  );

  return { admin, editor, viewer, outsider, project: created.project, issue };
}

async function captureError(callback: () => Promise<unknown>) {
  try {
    await callback();
  } catch (error) {
    if (!isAppError(error)) {
      throw error;
    }
    return error;
  }
  throw new Error("Expected the callback to throw");
}

describe("worklogs", () => {
  it("logs time, totals it, and exposes edit rights by author", async () => {
    const data = await fixture();

    const created = await db.transaction((tx) =>
      createWorklog(tx, {
        issueId: data.issue.id,
        actorId: data.editor.id,
        instanceAdmin: false,
        startedAt: new Date("2026-12-01T09:00:00Z"),
        timeSpentSeconds: 90 * 60,
        comment: "Investigated the export",
      }),
    );

    const editorList = await listWorklogs(db, {
      issueId: data.issue.id,
      actorId: data.editor.id,
      instanceAdmin: false,
    });
    expect(editorList.totalSeconds).toBe(90 * 60);
    expect(editorList.items).toHaveLength(1);
    expect(editorList.items[0]?.canEdit).toBe(true);
    expect(editorList.items[0]?.author.name).toBe("Test Person");

    const viewerList = await listWorklogs(db, {
      issueId: data.issue.id,
      actorId: data.viewer.id,
      instanceAdmin: false,
    });
    expect(viewerList.items[0]?.canEdit).toBe(false);

    const adminList = await listWorklogs(db, {
      issueId: data.issue.id,
      actorId: data.admin.id,
      instanceAdmin: false,
    });
    expect(adminList.items[0]?.canEdit).toBe(true);
    expect(created.timeSpentSeconds).toBe(90 * 60);
  });

  it("validates duration, comment, and date", async () => {
    const data = await fixture();

    const tooShort = await captureError(() =>
      db.transaction((tx) =>
        createWorklog(tx, {
          issueId: data.issue.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          timeSpentSeconds: 30,
        }),
      ),
    );
    expect(tooShort.code).toBe("BAD_REQUEST");

    const tooLong = await captureError(() =>
      db.transaction((tx) =>
        createWorklog(tx, {
          issueId: data.issue.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          timeSpentSeconds: 90_000,
        }),
      ),
    );
    expect(tooLong.code).toBe("BAD_REQUEST");

    const badDate = await captureError(() =>
      db.transaction((tx) =>
        createWorklog(tx, {
          issueId: data.issue.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          startedAt: "not-a-date",
          timeSpentSeconds: 600,
        }),
      ),
    );
    expect(badDate.code).toBe("BAD_REQUEST");

    const longComment = await captureError(() =>
      db.transaction((tx) =>
        createWorklog(tx, {
          issueId: data.issue.id,
          actorId: data.editor.id,
          instanceAdmin: false,
          timeSpentSeconds: 600,
          comment: "x".repeat(2_001),
        }),
      ),
    );
    expect(longComment.code).toBe("BAD_REQUEST");
  });

  it("lets the author edit/delete and blocks other editors", async () => {
    const data = await fixture();
    const anotherEditor = await createUser("editor2@example.com");
    await db.transaction((tx) =>
      addProjectMember(tx, {
        projectId: data.project.id,
        userId: anotherEditor.id,
        role: "editor",
        actorId: data.admin.id,
        instanceAdmin: false,
      }),
    );

    const worklog = await db.transaction((tx) =>
      createWorklog(tx, {
        issueId: data.issue.id,
        actorId: data.editor.id,
        instanceAdmin: false,
        timeSpentSeconds: 3_600,
      }),
    );

    await db.transaction((tx) =>
      updateWorklog(tx, {
        worklogId: worklog.id,
        actorId: data.editor.id,
        instanceAdmin: false,
        timeSpentSeconds: 7_200,
        comment: "Revised",
      }),
    );

    const afterUpdate = await listWorklogs(db, {
      issueId: data.issue.id,
      actorId: data.editor.id,
      instanceAdmin: false,
    });
    expect(afterUpdate.totalSeconds).toBe(7_200);
    expect(afterUpdate.items[0]?.comment).toBe("Revised");

    const forbidden = await captureError(() =>
      db.transaction((tx) =>
        updateWorklog(tx, {
          worklogId: worklog.id,
          actorId: anotherEditor.id,
          instanceAdmin: false,
          timeSpentSeconds: 60,
        }),
      ),
    );
    expect(forbidden.code).toBe("FORBIDDEN");

    await db.transaction((tx) =>
      updateWorklog(tx, {
        worklogId: worklog.id,
        actorId: data.admin.id,
        instanceAdmin: false,
        timeSpentSeconds: 1_800,
      }),
    );

    await db.transaction((tx) =>
      deleteWorklog(tx, {
        worklogId: worklog.id,
        actorId: data.admin.id,
        instanceAdmin: false,
      }),
    );

    const afterDelete = await listWorklogs(db, {
      issueId: data.issue.id,
      actorId: data.editor.id,
      instanceAdmin: false,
    });
    expect(afterDelete.items).toHaveLength(0);

    const events = await db
      .select()
      .from(issueEvents)
      .where(eq(issueEvents.issueId, data.issue.id));
    expect(events.map((event) => event.type)).toEqual(
      expect.arrayContaining(["worklog_added", "worklog_updated", "worklog_deleted"]),
    );
  });

  it("enforces viewer, editor, and outsider permissions", async () => {
    const data = await fixture();

    const viewerError = await captureError(() =>
      db.transaction((tx) =>
        createWorklog(tx, {
          issueId: data.issue.id,
          actorId: data.viewer.id,
          instanceAdmin: false,
          timeSpentSeconds: 600,
        }),
      ),
    );
    expect(viewerError.code).toBe("FORBIDDEN");

    const outsiderList = await captureError(() =>
      listWorklogs(db, {
        issueId: data.issue.id,
        actorId: data.outsider.id,
        instanceAdmin: false,
      }),
    );
    expect(outsiderList.code).toBe("NOT_FOUND");

    const outsiderLog = await captureError(() =>
      db.transaction((tx) =>
        createWorklog(tx, {
          issueId: data.issue.id,
          actorId: data.outsider.id,
          instanceAdmin: false,
          timeSpentSeconds: 600,
        }),
      ),
    );
    expect(outsiderLog.code).toBe("NOT_FOUND");
  });
});
