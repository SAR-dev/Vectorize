import {
  createDatabase,
  type Database,
  issueFieldValues,
  issues,
  type ProjectIssueType,
  projectFields,
  projectIssueTypes,
  type Sql,
  users,
} from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  archiveProjectField,
  archiveProjectIssueType,
  createProjectField,
  createProjectIssueType,
  isAppError,
  listProjectFields,
  listProjectIssueTypes,
  newId,
  reindexSearch,
  updateProjectField,
} from "./index";
import { createIssue, updateIssue } from "./issues";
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
  await sql`truncate table rate_limits, login_tokens, sessions, memberships, issue_field_values, issue_events, issues, project_fields, project_issue_types, project_events, transitions, statuses, projects, users cascade`;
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

async function createProjectFixture() {
  const admin = await createUser("admin@example.com");
  const editor = await createUser("editor@example.com");
  const viewer = await createUser("viewer@example.com");
  const outsider = await createUser("outsider@example.com");

  const created = await db.transaction((tx) =>
    createProject(tx, {
      name: "Test project",
      key: "TEST",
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

  return { admin, editor, viewer, outsider, ...created };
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

describe("project issue types", () => {
  it("seeds five types with one default and allows a custom task type", async () => {
    const fixture = await createProjectFixture();
    const types = await listProjectIssueTypes(db, fixture.project.id);

    expect(types).toHaveLength(5);
    expect(types.filter((type) => type.isDefault)).toHaveLength(1);
    expect(types.find((type) => type.isDefault)?.baseType).toBe("task");

    const spike = await db.transaction((tx) =>
      createProjectIssueType(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        key: "spike",
        name: "Spike",
        baseType: "task",
      }),
    );

    expect(spike.baseType).toBe("task");
    expect(spike.archivedAt).toBeNull();
  });

  it("keeps hierarchy on the base type and rejects epic parents", async () => {
    const fixture = await createProjectFixture();
    const epic = await db.transaction((tx) =>
      createProjectIssueType(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        key: "initiative",
        name: "Initiative",
        baseType: "epic",
      }),
    );

    const parent = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        type: "task",
        title: "Parent task",
      }),
    );

    const error = await captureError(() =>
      db.transaction((tx) =>
        createIssue(tx, {
          projectId: fixture.project.id,
          actorId: fixture.admin.id,
          instanceAdmin: false,
          type: "epic",
          issueTypeId: epic.id,
          parentId: parent.id,
          title: "Child initiative",
        }),
      ),
    );

    expect(error.code).toBe("BAD_REQUEST");
  });

  it("requires a replacement when archiving the default type", async () => {
    const fixture = await createProjectFixture();
    const types = await listProjectIssueTypes(db, fixture.project.id);
    const currentDefault = types.find((type) => type.isDefault) as ProjectIssueType;
    const replacement = types.find((type) => type.key === "bug") as ProjectIssueType;

    const error = await captureError(() =>
      db.transaction((tx) =>
        archiveProjectIssueType(tx, {
          projectId: fixture.project.id,
          actorId: fixture.admin.id,
          instanceAdmin: false,
          issueTypeId: currentDefault.id,
        }),
      ),
    );
    expect(error.code).toBe("BAD_REQUEST");

    const archived = await db.transaction((tx) =>
      archiveProjectIssueType(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        issueTypeId: currentDefault.id,
        replacementTypeId: replacement.id,
      }),
    );

    expect(archived.archivedAt).not.toBeNull();
    const nextTypes = await listProjectIssueTypes(db, fixture.project.id);
    expect(nextTypes.find((type) => type.isDefault)?.id).toBe(replacement.id);
    expect(nextTypes.some((type) => type.id === currentDefault.id)).toBe(false);
  });

  it("enforces admin-only type management", async () => {
    const fixture = await createProjectFixture();

    const editorError = await captureError(() =>
      db.transaction((tx) =>
        createProjectIssueType(tx, {
          projectId: fixture.project.id,
          actorId: fixture.editor.id,
          instanceAdmin: false,
          key: "ops",
          name: "Ops",
          baseType: "task",
        }),
      ),
    );
    expect(editorError.code).toBe("FORBIDDEN");

    const outsiderError = await captureError(() =>
      db.transaction((tx) =>
        createProjectIssueType(tx, {
          projectId: fixture.project.id,
          actorId: fixture.outsider.id,
          instanceAdmin: false,
          key: "ops",
          name: "Ops",
          baseType: "task",
        }),
      ),
    );
    expect(outsiderError.code).toBe("NOT_FOUND");
  });
});

describe("project custom fields", () => {
  it("validates required select values and persists them", async () => {
    const fixture = await createProjectFixture();

    const severity = await db.transaction((tx) =>
      createProjectField(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        key: "severity",
        name: "Severity",
        type: "select",
        required: true,
        config: {
          options: [
            { id: "high", label: "High" },
            { id: "low", label: "Low" },
          ],
        },
      }),
    );

    const missing = await captureError(() =>
      db.transaction((tx) =>
        createIssue(tx, {
          projectId: fixture.project.id,
          actorId: fixture.admin.id,
          instanceAdmin: false,
          type: "task",
          title: "Missing severity",
        }),
      ),
    );
    expect(missing.code).toBe("BAD_REQUEST");

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        type: "task",
        title: "Has severity",
        fieldValues: [{ fieldId: severity.id, value: "high" }],
      }),
    );

    const values = await db
      .select()
      .from(issueFieldValues)
      .where(eq(issueFieldValues.issueId, issue.id));
    expect(values).toHaveLength(1);
    expect(values[0]?.value).toBe("high");

    const invalid = await captureError(() =>
      db.transaction((tx) =>
        createIssue(tx, {
          projectId: fixture.project.id,
          actorId: fixture.admin.id,
          instanceAdmin: false,
          type: "task",
          title: "Bad severity",
          fieldValues: [{ fieldId: severity.id, value: "critical" }],
        }),
      ),
    );
    expect(invalid.code).toBe("BAD_REQUEST");
  });

  it("rejects removing an option already in use", async () => {
    const fixture = await createProjectFixture();
    const severity = await db.transaction((tx) =>
      createProjectField(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        key: "severity",
        name: "Severity",
        type: "select",
        config: {
          options: [
            { id: "high", label: "High" },
            { id: "low", label: "Low" },
          ],
        },
      }),
    );

    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        type: "task",
        title: "Uses high",
        fieldValues: [{ fieldId: severity.id, value: "high" }],
      }),
    );

    const error = await captureError(() =>
      db.transaction((tx) =>
        updateProjectField(tx, {
          projectId: fixture.project.id,
          actorId: fixture.admin.id,
          instanceAdmin: false,
          fieldId: severity.id,
          config: { options: [{ id: "low", label: "Low" }] },
        }),
      ),
    );

    expect(error.code).toBe("BAD_REQUEST");
  });

  it("archives a field but keeps existing values", async () => {
    const fixture = await createProjectFixture();
    const field = await db.transaction((tx) =>
      createProjectField(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        key: "note",
        name: "Note",
        type: "text",
      }),
    );
    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        type: "task",
        title: "With note",
        fieldValues: [{ fieldId: field.id, value: "keep me" }],
      }),
    );

    await db.transaction((tx) =>
      archiveProjectField(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        fieldId: field.id,
      }),
    );

    const visible = await listProjectFields(db, fixture.project.id);
    expect(visible.some((row) => row.id === field.id)).toBe(false);

    const [stored] = await db
      .select()
      .from(issueFieldValues)
      .where(eq(issueFieldValues.issueId, issue.id));
    expect(stored?.value).toBe("keep me");
  });

  it("indexes text field values and keeps reindex idempotent", async () => {
    const fixture = await createProjectFixture();
    const field = await db.transaction((tx) =>
      createProjectField(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        key: "customer",
        name: "Customer",
        type: "text",
      }),
    );
    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        type: "task",
        title: "Indexed field issue",
        fieldValues: [{ fieldId: field.id, value: "Acme" }],
      }),
    );

    const [created] = await db.select().from(issues).where(eq(issues.id, issue.id)).limit(1);
    expect(created?.searchBody).toContain("acme");

    await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: issue.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        version: created?.version ?? 1,
        fieldValues: [{ fieldId: field.id, value: "Globex" }],
      }),
    );

    const [updated] = await db.select().from(issues).where(eq(issues.id, issue.id)).limit(1);
    expect(updated?.searchBody).toContain("globex");
    expect(updated?.searchBody).not.toContain("acme");

    await reindexSearch(db, { batchSize: 100 });
    const [reindexed] = await db.select().from(issues).where(eq(issues.id, issue.id)).limit(1);
    expect(reindexed?.searchBody).toContain("globex");
    expect(reindexed?.searchBody).not.toContain("acme");
  });

  it("enforces admin-only field management", async () => {
    const fixture = await createProjectFixture();

    const editorError = await captureError(() =>
      db.transaction((tx) =>
        createProjectField(tx, {
          projectId: fixture.project.id,
          actorId: fixture.editor.id,
          instanceAdmin: false,
          key: "note",
          name: "Note",
          type: "text",
        }),
      ),
    );
    expect(editorError.code).toBe("FORBIDDEN");

    const viewerError = await captureError(() =>
      db.transaction((tx) =>
        createProjectField(tx, {
          projectId: fixture.project.id,
          actorId: fixture.viewer.id,
          instanceAdmin: false,
          key: "note",
          name: "Note",
          type: "text",
        }),
      ),
    );
    expect(viewerError.code).toBe("FORBIDDEN");

    const outsiderError = await captureError(() =>
      db.transaction((tx) =>
        createProjectField(tx, {
          projectId: fixture.project.id,
          actorId: fixture.outsider.id,
          instanceAdmin: false,
          key: "note",
          name: "Note",
          type: "text",
        }),
      ),
    );
    expect(outsiderError.code).toBe("NOT_FOUND");
  });

  it("rejects a type or field from another project", async () => {
    const first = await createProjectFixture();
    const otherOwner = await createUser("other@example.com");
    const other = await db.transaction((tx) =>
      createProject(tx, {
        name: "Other project",
        key: "OTHER",
        access: "private",
        creatorId: otherOwner.id,
      }),
    );
    const otherType = other.issueTypes.find((type) => type.baseType === "task") as ProjectIssueType;

    const typeError = await captureError(() =>
      db.transaction((tx) =>
        createIssue(tx, {
          projectId: first.project.id,
          actorId: first.admin.id,
          instanceAdmin: false,
          type: "task",
          issueTypeId: otherType.id,
          title: "Wrong project type",
        }),
      ),
    );
    expect(typeError.code).toBe("BAD_REQUEST");

    const field = await db.transaction((tx) =>
      createProjectField(tx, {
        projectId: other.project.id,
        actorId: otherOwner.id,
        instanceAdmin: false,
        key: "note",
        name: "Note",
        type: "text",
      }),
    );

    const fieldError = await captureError(() =>
      db.transaction((tx) =>
        createIssue(tx, {
          projectId: first.project.id,
          actorId: first.admin.id,
          instanceAdmin: false,
          type: "task",
          title: "Wrong project field",
          fieldValues: [{ fieldId: field.id, value: "nope" }],
        }),
      ),
    );
    expect(fieldError.code).toBe("BAD_REQUEST");
  });
});

describe("issue type and field storage", () => {
  it("stores the base type and issue_type_id", async () => {
    const fixture = await createProjectFixture();
    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: fixture.project.id,
        actorId: fixture.admin.id,
        instanceAdmin: false,
        type: "bug",
        title: "Backfilled bug",
      }),
    );

    const [stored] = await db.select().from(issues).where(eq(issues.id, issue.id)).limit(1);
    expect(stored).toBeTruthy();
    if (!stored) {
      throw new Error("Missing issue");
    }
    expect(stored.issueTypeId).toBeTruthy();
    expect(stored.type).toBe("bug");

    const [type] = await db
      .select()
      .from(projectIssueTypes)
      .where(eq(projectIssueTypes.id, stored.issueTypeId))
      .limit(1);
    expect(type?.baseType).toBe("bug");

    const [field] = await db
      .select()
      .from(projectFields)
      .where(eq(projectFields.projectId, fixture.project.id))
      .limit(1);
    expect(field).toBeUndefined();
  });
});
