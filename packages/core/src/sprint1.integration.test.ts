import {
  createDatabase,
  type Database,
  entityLinks,
  issueEvents,
  issueLabels as issueLabelsTable,
  issues,
  labels,
  loginTokens,
  memberships,
  projectIssueTypes,
  projects,
  type Sql,
  sprintDailyStats,
  statuses,
  transitions,
  users,
} from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  type AuthSettings,
  addIssueLink,
  addProjectMember,
  bulkUpdateIssues,
  completeSprint,
  createComment,
  createIssue,
  createLabel,
  createSprint,
  createStatus,
  deleteComment,
  deleteLabel,
  deleteStatus,
  getIssueDetail,
  getWatchState,
  inviteUser,
  isAppError,
  listComments,
  listDeletedIssues,
  listIssues,
  listNotifications,
  listProjectBlocksLinks,
  listProjectMembers,
  listProjects,
  listSessions,
  markAllNotificationsRead,
  markNotificationRead,
  moveIssue,
  newId,
  peekLoginToken,
  permanentlyDeleteIssue,
  purgeDeletedIssues,
  removeProjectMember,
  requestLogin,
  resolveSession,
  restoreIssue,
  revokeAllSessions,
  revokeInvitation,
  setInitialStatus,
  setTransition,
  softDeleteIssue,
  startSprint,
  transitionIssue,
  unreadNotificationCount,
  updateComment,
  updateIssue,
  updateLabel,
  updateProjectMember,
  updateStatus,
  verifyLoginCode,
  verifyLoginToken,
  watchIssue,
} from "./index";
import { createProject } from "./projects";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: Sql;

const appSecret = "0123456789abcdef0123456789abcdef";

const baseSettings: AuthSettings = {
  appUrl: "http://localhost:3000",
  appSecret,
  initialAdminEmail: null,
  allowedEmailDomains: [],
  loginTokenTtlMinutes: 15,
  sessionTtlDays: 30,
};

function settings(overrides: Partial<AuthSettings> = {}): AuthSettings {
  return { ...baseSettings, ...overrides };
}

async function createUser(input: {
  email: string;
  status?: "invited" | "active" | "deactivated";
  isAdmin?: boolean;
  isPlaceholder?: boolean;
}) {
  const [user] = await db
    .insert(users)
    .values({
      id: newId(),
      email: input.email,
      name: "Test Person",
      status: input.status ?? "active",
      isAdmin: input.isAdmin ?? false,
      isPlaceholder: input.isPlaceholder ?? false,
    })
    .returning();

  if (!user) {
    throw new Error("Could not create the test user");
  }

  return user;
}

async function request(email: string, overrides: Partial<AuthSettings> = {}) {
  return db.transaction((tx) =>
    requestLogin(tx, {
      email,
      ip: null,
      settings: settings(overrides),
      now: new Date("2026-01-01T00:00:00.000Z"),
    }),
  );
}

async function verifyToken(token: string, overrides: Partial<AuthSettings> = {}) {
  return db.transaction((tx) =>
    verifyLoginToken(tx, {
      token,
      ip: null,
      settings: settings(overrides),
      now: new Date("2026-01-01T00:01:00.000Z"),
    }),
  );
}

async function verifyCode(email: string, code: string, overrides: Partial<AuthSettings> = {}) {
  return db.transaction((tx) =>
    verifyLoginCode(tx, {
      email,
      code,
      ip: null,
      settings: settings(overrides),
      now: new Date("2026-01-01T00:01:00.000Z"),
    }),
  );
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

async function insertTestIssue(input: {
  projectId: string;
  statusId: string;
  reporterId: string;
  number?: number;
}) {
  const [issueType] = await db
    .select({ id: projectIssueTypes.id })
    .from(projectIssueTypes)
    .where(
      and(eq(projectIssueTypes.projectId, input.projectId), eq(projectIssueTypes.baseType, "task")),
    )
    .limit(1);

  if (!issueType) {
    throw new Error("Test project has no task issue type");
  }

  const [issue] = await db
    .insert(issues)
    .values({
      id: newId(),
      projectId: input.projectId,
      number: input.number ?? 1,
      type: "task",
      issueTypeId: issueType.id,
      title: "Integration issue",
      statusId: input.statusId,
      reporterId: input.reporterId,
      rank: "a0",
    })
    .returning();

  if (!issue) {
    throw new Error("Could not create the test issue");
  }

  return issue;
}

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
  await sql`truncate table rate_limits, login_tokens, sessions, memberships, issue_events, issues, transitions, statuses, projects, users cascade`;
});

describe("passwordless auth", () => {
  it("issues a token only for an active user while writing the same row for unknown addresses", async () => {
    const user = await createUser({ email: "active@example.com" });
    const known = await request(user.email);
    const unknown = await request("missing@example.com");

    expect(known.eligible).toBe(true);
    expect(known.email?.to).toBe("active@example.com");
    expect(known.email?.html).toContain('src="http://localhost:3000/icons/icon-192.png"');
    expect(unknown.eligible).toBe(false);
    expect(unknown.email).toBeNull();

    const rows = await db.select().from(loginTokens);
    expect(rows).toHaveLength(2);
  });

  it("escapes user-controlled names in the HTML email", async () => {
    const user = await createUser({ email: "escape@example.com" });
    await db.update(users).set({ name: "<script>alert(1)</script>" }).where(eq(users.id, user.id));

    const issued = await request(user.email);

    expect(issued.email?.html).not.toContain("<script>alert(1)</script>");
    expect(issued.email?.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("does not consume on peek and consumes once on verify", async () => {
    const user = await createUser({ email: "peek@example.com" });
    const issued = await request(user.email);

    const peekNow = new Date("2026-01-01T00:00:30.000Z");
    expect((await peekLoginToken(db, issued.token, peekNow))?.email).toBe(user.email);

    const first = await verifyToken(issued.token);
    expect(first.ok).toBe(true);
    expect(await peekLoginToken(db, issued.token, peekNow)).toBeNull();

    const second = await verifyToken(issued.token);
    expect(second.ok).toBe(false);
  });

  it("locks the code after five wrong attempts, even if the sixth is correct", async () => {
    const user = await createUser({ email: "lockout@example.com" });
    const issued = await request(user.email);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await verifyCode(user.email, "000000")).ok).toBe(false);
    }

    expect((await verifyCode(user.email, issued.code)).ok).toBe(false);

    const [row] = await db
      .select()
      .from(loginTokens)
      .where(eq(loginTokens.email, user.email))
      .limit(1);

    expect(row?.attempts).toBe(5);
    expect(row?.consumedAt).not.toBeNull();
  });

  it("rate limits five requests per address per hour", async () => {
    for (let index = 0; index < 5; index += 1) {
      await request("limit@example.com");
    }

    const error = await captureError(() => request("limit@example.com"));
    expect(error.code).toBe("RATE_LIMITED");
  });

  it("activates invited users and rejects deactivated and placeholder users", async () => {
    await createUser({ email: "invited@example.com", status: "invited" });
    await createUser({ email: "off@example.com", status: "deactivated" });
    await createUser({ email: "placeholder@example.com", isPlaceholder: true });

    const invited = await request("invited@example.com");
    expect((await verifyCode("invited@example.com", invited.code)).ok).toBe(true);

    const [activated] = await db.select().from(users).where(eq(users.email, "invited@example.com"));
    expect(activated?.status).toBe("active");

    const deactivated = await request("off@example.com");
    expect(deactivated.eligible).toBe(false);
    expect((await verifyCode("off@example.com", deactivated.code)).ok).toBe(false);

    const placeholder = await request("placeholder@example.com");
    expect(placeholder.eligible).toBe(false);
    expect((await verifyCode("placeholder@example.com", placeholder.code)).ok).toBe(false);
  });

  it("requires an invitation for new accounts and bootstraps the first admin", async () => {
    const domainSettings = { allowedEmailDomains: ["example.com"] };
    const blocked = await request("new.person@example.com", domainSettings);
    expect(blocked.eligible).toBe(false);
    expect(blocked.email).toBeNull();

    await db.transaction((tx) =>
      inviteUser(tx, {
        email: "new.person@example.com",
        allowedEmailDomains: domainSettings.allowedEmailDomains,
      }),
    );

    const issued = await request("new.person@example.com", domainSettings);
    expect(issued.eligible).toBe(true);

    const login = await verifyCode("new.person@example.com", issued.code, domainSettings);
    expect(login.ok).toBe(true);

    if (!login.ok) {
      throw new Error("Expected a session");
    }

    expect(login.session.user.isAdmin).toBe(false);
    expect(login.session.user.status).toBe("active");

    const invited = await db.transaction((tx) =>
      inviteUser(tx, {
        email: "revoked@example.com",
        allowedEmailDomains: domainSettings.allowedEmailDomains,
      }),
    );
    await db.transaction((tx) => revokeInvitation(tx, { userId: invited.id }));
    const revoked = await request("revoked@example.com", domainSettings);
    expect(revoked.eligible).toBe(false);

    await expect(
      db.transaction((tx) =>
        inviteUser(tx, {
          email: "wrong@other.example",
          allowedEmailDomains: domainSettings.allowedEmailDomains,
        }),
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", reason: "INVITE_DOMAIN" });

    await sql`truncate table rate_limits, login_tokens, sessions, memberships, issue_events, issues, transitions, statuses, projects, users cascade`;

    const bootstrapSettings = { initialAdminEmail: "boss@example.com" };
    const bootstrap = await request("boss@example.com", bootstrapSettings);
    const adminLogin = await verifyCode("boss@example.com", bootstrap.code, bootstrapSettings);

    expect(adminLogin.ok).toBe(true);

    if (!adminLogin.ok) {
      throw new Error("Expected an admin session");
    }

    expect(adminLogin.session.user.isAdmin).toBe(true);
  });

  it("revokes all sessions immediately", async () => {
    const user = await createUser({ email: "sessions@example.com" });

    const firstCode = await request(user.email);
    const first = await verifyCode(user.email, firstCode.code);
    const secondCode = await request(user.email);
    const second = await verifyCode(user.email, secondCode.code);

    if (!first.ok || !second.ok) {
      throw new Error("Expected both logins to succeed");
    }

    expect(
      await listSessions(db, user.id, "none", new Date("2026-01-01T00:02:00.000Z")),
    ).toHaveLength(2);
    await db.transaction((tx) => revokeAllSessions(tx, user.id));

    expect(await resolveSession(db, first.session.token, settings())).toBeNull();
    expect(await resolveSession(db, second.session.token, settings())).toBeNull();
  });

  it("slides expiry at most once every ten minutes", async () => {
    const user = await createUser({ email: "slide@example.com" });
    const issued = await request(user.email);
    const login = await verifyToken(issued.token);

    if (!login.ok) {
      throw new Error("Expected a session");
    }

    const elevenMinutes = new Date("2026-01-01T00:12:00.000Z");
    const first = await resolveSession(db, login.session.token, settings(), elevenMinutes);
    expect(first).not.toBeNull();

    const oneMinuteLater = new Date("2026-01-01T00:13:00.000Z");
    const second = await resolveSession(db, login.session.token, settings(), oneMinuteLater);

    expect(second?.session.expiresAt.getTime()).toBe(first?.session.expiresAt.getTime());
  });
});

describe("projects and workflows", () => {
  it("creates a project, default workflow, transitions, and creator membership", async () => {
    const creator = await createUser({ email: "creator@example.com" });

    const created = await db.transaction((tx) =>
      createProject(tx, {
        name: "Product website",
        key: "PROD",
        workflow: "simple",
        access: "edit",
        creatorId: creator.id,
      }),
    );

    expect(created.project.key).toBe("PROD");
    expect(created.statuses.map((status) => status.name)).toEqual(["To Do", "In Progress", "Done"]);
    expect(created.statuses.filter((status) => status.isInitial)).toHaveLength(1);

    const transitionRows = await db
      .select()
      .from(transitions)
      .where(eq(transitions.projectId, created.project.id));
    expect(transitionRows).toHaveLength(3);

    const [membership] = await db
      .select()
      .from(memberships)
      .where(eq(memberships.resourceId, created.project.id));
    expect(membership?.role).toBe("admin");

    const listed = await listProjects(db, {
      userId: creator.id,
      isInstanceAdmin: false,
    });
    expect(listed.map((project) => project.key)).toEqual(["PROD"]);
  });

  it("manages project members and protects the last admin", async () => {
    const creator = await createUser({ email: "owner@example.com" });
    const member = await createUser({ email: "member@example.com" });
    const created = await db.transaction((tx) =>
      createProject(tx, {
        name: "Member project",
        key: "MEMB",
        access: "private",
        creatorId: creator.id,
      }),
    );

    await db.transaction((tx) =>
      addProjectMember(tx, {
        projectId: created.project.id,
        userId: member.id,
        role: "viewer",
        actorId: creator.id,
        instanceAdmin: false,
      }),
    );
    expect(await listProjectMembers(db, created.project.id)).toHaveLength(2);

    await db.transaction((tx) =>
      updateProjectMember(tx, {
        projectId: created.project.id,
        userId: member.id,
        role: "editor",
        actorId: creator.id,
        instanceAdmin: false,
      }),
    );
    const editor = (await listProjectMembers(db, created.project.id)).find(
      (row) => row.id === member.id,
    );
    expect(editor?.role).toBe("editor");

    const denied = await captureError(() =>
      db.transaction((tx) =>
        addProjectMember(tx, {
          projectId: created.project.id,
          userId: creator.id,
          role: "viewer",
          actorId: member.id,
          instanceAdmin: false,
        }),
      ),
    );
    expect(denied.code).toBe("FORBIDDEN");

    const lastAdmin = await captureError(() =>
      db.transaction((tx) =>
        updateProjectMember(tx, {
          projectId: created.project.id,
          userId: creator.id,
          role: "viewer",
          actorId: creator.id,
          instanceAdmin: false,
        }),
      ),
    );
    expect(lastAdmin).toMatchObject({ code: "CONFLICT", reason: "LAST_ADMIN" });

    await db.transaction((tx) =>
      updateProjectMember(tx, {
        projectId: created.project.id,
        userId: member.id,
        role: "admin",
        actorId: creator.id,
        instanceAdmin: false,
      }),
    );
    await db.transaction((tx) =>
      removeProjectMember(tx, {
        projectId: created.project.id,
        userId: creator.id,
        actorId: member.id,
        instanceAdmin: false,
      }),
    );
    const remaining = await listProjectMembers(db, created.project.id);
    expect(remaining.map((row) => row.id)).toEqual([member.id]);
  });

  it("rejects invalid, reserved, and duplicate keys", async () => {
    const creator = await createUser({ email: "keys@example.com" });

    const invalid = await captureError(() =>
      db.transaction((tx) =>
        createProject(tx, {
          name: "Bad",
          key: "1BAD",
          access: "private",
          creatorId: creator.id,
        }),
      ),
    );
    expect(invalid.reason).toBe("KEY_INVALID");

    const reserved = await captureError(() =>
      db.transaction((tx) =>
        createProject(tx, {
          name: "Reserved",
          key: "ADMIN",
          access: "private",
          creatorId: creator.id,
        }),
      ),
    );
    expect(reserved.reason).toBe("KEY_RESERVED");

    await db.transaction((tx) =>
      createProject(tx, {
        name: "First",
        key: "SAME",
        access: "private",
        creatorId: creator.id,
      }),
    );

    const duplicate = await captureError(() =>
      db.transaction((tx) =>
        createProject(tx, {
          name: "Second",
          key: "SAME",
          access: "private",
          creatorId: creator.id,
        }),
      ),
    );
    expect(duplicate.code).toBe("CONFLICT");
    expect(duplicate.reason).toBe("KEY_TAKEN");
  });

  it("hides private projects from non-members and exposes default-role projects", async () => {
    const owner = await createUser({ email: "owner@example.com" });
    const outsider = await createUser({ email: "outsider@example.com" });

    await db.transaction((tx) =>
      createProject(tx, {
        name: "Secret",
        key: "SECRET",
        access: "private",
        creatorId: owner.id,
      }),
    );
    await db.transaction((tx) =>
      createProject(tx, {
        name: "Open",
        key: "OPEN",
        access: "view",
        creatorId: owner.id,
      }),
    );

    const memberVisible = await listProjects(db, {
      userId: outsider.id,
      isInstanceAdmin: false,
    });
    expect(memberVisible.map((project) => project.key)).toEqual(["OPEN"]);
    expect(memberVisible[0]?.defaultRole).toBe("viewer");

    const visible = await listProjects(db, {
      userId: outsider.id,
      isInstanceAdmin: true,
    });
    expect(visible.map((project) => project.key).sort()).toEqual(["OPEN", "SECRET"]);

    const [secretProject] = await db.select().from(projects).where(eq(projects.key, "SECRET"));
    if (!secretProject) {
      throw new Error("Missing secret project");
    }

    await db.insert(memberships).values({
      id: newId(),
      userId: outsider.id,
      resourceType: "project",
      resourceId: secretProject.id,
      role: "viewer",
    });

    const withMembership = await listProjects(db, {
      userId: outsider.id,
      isInstanceAdmin: false,
    });
    expect(withMembership.map((project) => project.key).sort()).toEqual(["OPEN", "SECRET"]);
  });

  it("sets and clears resolved_at and enforces transition rules", async () => {
    const creator = await createUser({ email: "flow@example.com" });
    const created = await db.transaction((tx) =>
      createProject(tx, {
        name: "Flow",
        key: "FLOW",
        access: "private",
        creatorId: creator.id,
      }),
    );

    const todo = created.statuses.find((status) => status.name === "To Do");
    const inProgress = created.statuses.find((status) => status.name === "In Progress");
    const done = created.statuses.find((status) => status.name === "Done");

    if (!todo || !inProgress || !done) {
      throw new Error("Missing simple statuses");
    }

    const issue = await insertTestIssue({
      projectId: created.project.id,
      statusId: todo.id,
      reporterId: creator.id,
    });

    const started = await db.transaction((tx) =>
      transitionIssue(tx, {
        issueId: issue.id,
        toStatusId: inProgress.id,
        actorId: creator.id,
      }),
    );
    expect(started.resolvedAt).toBeNull();

    const finished = await db.transaction((tx) =>
      transitionIssue(tx, {
        issueId: issue.id,
        toStatusId: done.id,
        actorId: creator.id,
        now: new Date("2026-01-02T00:00:00.000Z"),
      }),
    );
    expect(finished.resolvedAt?.toISOString()).toBe("2026-01-02T00:00:00.000Z");

    const reopened = await db.transaction((tx) =>
      transitionIssue(tx, {
        issueId: issue.id,
        toStatusId: todo.id,
        actorId: creator.id,
      }),
    );
    expect(reopened.resolvedAt).toBeNull();

    await db
      .update(transitions)
      .set({ rules: { requireAssignee: true } })
      .where(
        and(
          eq(transitions.projectId, created.project.id),
          eq(transitions.toStatusId, done.id),
          isNull(transitions.fromStatusId),
        ),
      );

    const blocked = await captureError(() =>
      db.transaction((tx) =>
        transitionIssue(tx, {
          issueId: issue.id,
          toStatusId: done.id,
          actorId: creator.id,
        }),
      ),
    );
    expect(blocked.reason).toBe("REQUIRE_ASSIGNEE");

    const [assigned] = await db
      .update(issues)
      .set({ assigneeId: creator.id })
      .where(eq(issues.id, issue.id))
      .returning();
    expect(assigned?.assigneeId).toBe(creator.id);

    const allowed = await db.transaction((tx) =>
      transitionIssue(tx, {
        issueId: issue.id,
        toStatusId: done.id,
        actorId: creator.id,
      }),
    );
    expect(allowed.resolvedAt).not.toBeNull();

    const events = await db.select().from(issueEvents).where(eq(issueEvents.issueId, issue.id));
    expect(events).toHaveLength(4);
  });

  it("rejects a transition that the Dev template does not define", async () => {
    const creator = await createUser({ email: "devflow@example.com" });
    const created = await db.transaction((tx) =>
      createProject(tx, {
        name: "Dev flow",
        key: "DEVFLOW",
        workflow: "dev",
        access: "private",
        creatorId: creator.id,
      }),
    );

    const backlog = created.statuses.find((status) => status.name === "Backlog");
    const done = created.statuses.find((status) => status.name === "Done");

    if (!backlog || !done) {
      throw new Error("Missing dev statuses");
    }

    const issue = await insertTestIssue({
      projectId: created.project.id,
      statusId: backlog.id,
      reporterId: creator.id,
    });

    const error = await captureError(() =>
      db.transaction((tx) =>
        transitionIssue(tx, {
          issueId: issue.id,
          toStatusId: done.id,
          actorId: creator.id,
        }),
      ),
    );

    expect(error.code).toBe("BAD_REQUEST");
    expect(error.reason).toBe("NO_TRANSITION");
  });
});

describe("issues and query language", () => {
  async function setupIssueProject(email: string) {
    const user = await createUser({ email });
    const created = await db.transaction((tx) =>
      createProject(tx, {
        name: "Issue project",
        key: `I${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );

    const todo = created.statuses.find((status) => status.name === "To Do");
    const inProgress = created.statuses.find((status) => status.name === "In Progress");
    const done = created.statuses.find((status) => status.name === "Done");

    if (!todo || !inProgress || !done) {
      throw new Error("Missing simple workflow statuses");
    }

    return { user, project: created.project, todo, inProgress, done };
  }

  async function makeIssue(input: {
    projectId: string;
    actorId: string;
    statusId: string;
    title: string;
    type?: "epic" | "story" | "task" | "bug" | "subtask";
    priority?: "lowest" | "low" | "medium" | "high" | "highest";
    assigneeId?: string | null;
    startDate?: string | null;
    dueDate?: string | null;
    parentId?: string | null;
  }) {
    return db.transaction((tx) =>
      createIssue(tx, {
        projectId: input.projectId,
        actorId: input.actorId,
        instanceAdmin: false,
        type: input.type ?? "task",
        title: input.title,
        statusId: input.statusId,
        priority: input.priority,
        assigneeId: input.assigneeId,
        startDate: input.startDate,
        dueDate: input.dueDate,
        parentId: input.parentId,
      }),
    );
  }

  it("allocates consecutive numbers under 50 parallel creates", async () => {
    const { user, project, todo } = await setupIssueProject("parallel@example.com");

    const created = await Promise.all(
      Array.from({ length: 50 }, (_, index) =>
        makeIssue({
          projectId: project.id,
          actorId: user.id,
          statusId: todo.id,
          title: `Parallel issue ${index + 1}`,
        }),
      ),
    );

    expect(created.map((issue) => issue.number).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 50 }, (_, index) => index + 1),
    );
  });

  it("rejects due date before start date on create", async () => {
    const { user, project, todo } = await setupIssueProject("due-create@example.com");
    await expect(
      makeIssue({
        projectId: project.id,
        actorId: user.id,
        statusId: todo.id,
        title: "Bad dates",
        startDate: "2026-01-10",
        dueDate: "2026-01-09",
      }),
    ).rejects.toMatchObject({ reason: "DUE_BEFORE_START" });
  });

  it("rejects due date before start date on update", async () => {
    const { user, project, todo } = await setupIssueProject("due-update@example.com");
    const issue = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Date issue",
      startDate: "2026-01-10",
      dueDate: "2026-01-12",
    });

    await expect(
      db.transaction((tx) =>
        updateIssue(tx, {
          issueId: issue.id,
          actorId: user.id,
          instanceAdmin: false,
          version: 1,
          dueDate: "2026-01-09",
        }),
      ),
    ).rejects.toMatchObject({ reason: "DUE_BEFORE_START" });
  });

  it("rejects hierarchy violations", async () => {
    const { user, project, todo } = await setupIssueProject("hierarchy@example.com");
    const epic = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Epic",
      type: "epic",
    });
    const task = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Task",
      type: "task",
      parentId: epic.id,
    });

    await expect(
      makeIssue({
        projectId: project.id,
        actorId: user.id,
        statusId: todo.id,
        title: "Bad subtask",
        type: "subtask",
      }),
    ).rejects.toMatchObject({ reason: "HIERARCHY" });

    await expect(
      makeIssue({
        projectId: project.id,
        actorId: user.id,
        statusId: todo.id,
        title: "Task under task",
        type: "task",
        parentId: task.id,
      }),
    ).rejects.toMatchObject({ reason: "HIERARCHY" });

    await expect(
      makeIssue({
        projectId: project.id,
        actorId: user.id,
        statusId: todo.id,
        title: "Epic under task",
        type: "epic",
        parentId: task.id,
      }),
    ).rejects.toMatchObject({ reason: "HIERARCHY" });
  });

  it("uses optimistic locking and keeps exactly one event per write", async () => {
    const { user, project, todo } = await setupIssueProject("versions@example.com");
    const issue = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Versioned issue",
    });

    const first = await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: issue.id,
        actorId: user.id,
        instanceAdmin: false,
        version: 1,
        title: "Updated once",
      }),
    );
    expect(first.version).toBe(2);

    const conflict = await captureError(() =>
      db.transaction((tx) =>
        updateIssue(tx, {
          issueId: issue.id,
          actorId: user.id,
          instanceAdmin: false,
          version: 1,
          title: "Stale update",
        }),
      ),
    );
    expect(conflict.code).toBe("CONFLICT");

    const [row] = await db.select().from(issues).where(eq(issues.id, issue.id));
    expect(row?.title).toBe("Updated once");
    expect(row?.version).toBe(2);

    const events = await db.select().from(issueEvents).where(eq(issueEvents.issueId, issue.id));
    expect(events).toHaveLength(2);
  });

  it("filters issues with the query language, including Japanese and injection text", async () => {
    const { user, project, todo, inProgress, done } = await setupIssueProject("query@example.com");

    const [alpha] = await db
      .insert(labels)
      .values({ id: newId(), projectId: project.id, name: "alpha", color: null })
      .returning();

    if (!alpha) {
      throw new Error("Missing label");
    }

    const login = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Login error 請求書",
      type: "task",
      priority: "high",
      assigneeId: user.id,
      dueDate: "2020-01-01",
    });
    const crash = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: inProgress.id,
      title: "Crash on export",
      type: "bug",
      priority: "low",
    });
    const finished = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: done.id,
      title: "Finished thing",
      type: "task",
      priority: "medium",
    });

    await db.insert(issueLabelsTable).values({ issueId: login.id, labelId: alpha.id });

    const search = async (query: string) =>
      (
        await listIssues(db, {
          projectId: project.id,
          actorId: user.id,
          instanceAdmin: false,
          query,
          limit: 100,
        })
      ).items.map((item) => item.id);

    expect(await search('status:"In Progress"')).toEqual([crash.id]);
    expect((await search("type:task")).sort()).toEqual([login.id, finished.id].sort());
    expect(await search("priority>=high")).toEqual([login.id]);
    expect(await search("assignee:me")).toEqual([login.id]);
    expect(await search("label:alpha")).toEqual([login.id]);
    expect((await search("is:open")).sort()).toEqual([login.id, crash.id].sort());
    expect(await search("is:done")).toEqual([finished.id]);
    expect(await search("is:overdue")).toEqual([login.id]);
    expect(await search("請求書")).toEqual([login.id]);
    expect(await search('"\'"; drop table issues; --"')).toEqual([]);

    const stillThere = await db.select().from(issues);
    expect(stillThere.length).toBeGreaterThanOrEqual(3);
  });

  it("links issues, reports blocked-by, and soft-deletes", async () => {
    const { user, project, todo, done } = await setupIssueProject("links@example.com");
    const blocker = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Blocker",
    });
    const blocked = await makeIssue({
      projectId: project.id,
      actorId: user.id,
      statusId: todo.id,
      title: "Blocked",
    });

    await db.transaction((tx) =>
      addIssueLink(tx, {
        sourceIssueId: blocker.id,
        targetIssueId: blocked.id,
        type: "blocks",
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const blockedSearch = await listIssues(db, {
      projectId: project.id,
      actorId: user.id,
      instanceAdmin: false,
      query: "is:blocked",
    });
    expect(blockedSearch.items.map((item) => item.id)).toEqual([blocked.id]);

    const detail = await getIssueDetail(db, {
      issueId: blocked.id,
      actorId: user.id,
      instanceAdmin: false,
    });
    expect(detail.links[0]?.direction).toBe("incoming");
    expect(detail.links[0]?.issue.id).toBe(blocker.id);

    await db.transaction((tx) =>
      transitionIssue(tx, {
        issueId: blocker.id,
        toStatusId: done.id,
        actorId: user.id,
      }),
    );

    const afterResolve = await listIssues(db, {
      projectId: project.id,
      actorId: user.id,
      instanceAdmin: false,
      query: "is:blocked",
    });
    expect(afterResolve.items).toEqual([]);

    await db.transaction((tx) =>
      softDeleteIssue(tx, {
        issueId: blocked.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const afterDelete = await listIssues(db, {
      projectId: project.id,
      actorId: user.id,
      instanceAdmin: false,
    });
    expect(afterDelete.items.map((item) => item.id)).not.toContain(blocked.id);
  });
});

describe("workflow editor", () => {
  it("creates statuses, edits transitions, enforces rules, and deletes with replacement", async () => {
    const user = await createUser({ email: "workflow-editor@example.com" });
    const created = await db.transaction((tx) =>
      createProject(tx, {
        name: "Workflow editor",
        key: "WFE",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );
    const todo = created.statuses.find((status) => status.name === "To Do");
    const done = created.statuses.find((status) => status.name === "Done");

    if (!todo || !done) {
      throw new Error("Missing simple statuses");
    }

    const review = await db.transaction((tx) =>
      createStatus(tx, {
        projectId: created.project.id,
        actorId: user.id,
        instanceAdmin: false,
        name: "Review",
        category: "in_progress",
      }),
    );

    const renamed = await db.transaction((tx) =>
      updateStatus(tx, {
        statusId: review.id,
        actorId: user.id,
        instanceAdmin: false,
        name: "Code review",
      }),
    );
    expect(renamed?.name).toBe("Code review");

    await db.transaction((tx) =>
      setTransition(tx, {
        projectId: created.project.id,
        fromStatusId: todo.id,
        toStatusId: review.id,
        enabled: true,
        rules: { requireAssignee: true },
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    await db.transaction((tx) =>
      setTransition(tx, {
        projectId: created.project.id,
        fromStatusId: todo.id,
        toStatusId: review.id,
        enabled: true,
        rules: { requireComment: true },
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const transitionRows = await db
      .select()
      .from(transitions)
      .where(
        and(
          eq(transitions.projectId, created.project.id),
          eq(transitions.fromStatusId, todo.id),
          eq(transitions.toStatusId, review.id),
        ),
      );
    expect(transitionRows).toHaveLength(1);
    expect(transitionRows[0]?.rules.requireComment).toBe(true);
    expect(transitionRows[0]?.rules.requireAssignee).toBeUndefined();

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: created.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Needs review",
        statusId: todo.id,
      }),
    );

    const blocked = await captureError(() =>
      db.transaction((tx) =>
        transitionIssue(tx, {
          issueId: issue.id,
          toStatusId: review.id,
          actorId: user.id,
        }),
      ),
    );
    expect(blocked.reason).toBe("REQUIRE_COMMENT");

    await db.update(issues).set({ assigneeId: user.id }).where(eq(issues.id, issue.id));

    const moved = await db.transaction((tx) =>
      transitionIssue(tx, {
        issueId: issue.id,
        toStatusId: review.id,
        actorId: user.id,
        hasComment: true,
      }),
    );
    expect(moved.statusId).toBe(review.id);

    const initial = await db.transaction((tx) =>
      setInitialStatus(tx, { statusId: review.id, actorId: user.id, instanceAdmin: false }),
    );
    expect(initial.statusId).toBe(review.id);

    const [oldInitial] = await db.select().from(statuses).where(eq(statuses.id, todo.id));
    expect(oldInitial?.isInitial).toBe(false);

    await db.transaction((tx) =>
      deleteStatus(tx, {
        statusId: review.id,
        replacementStatusId: done.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const [afterDelete] = await db.select().from(issues).where(eq(issues.id, issue.id));
    expect(afterDelete?.statusId).toBe(done.id);
    expect(afterDelete?.resolvedAt).not.toBeNull();

    const deletedStatus = await db.select().from(statuses).where(eq(statuses.id, review.id));
    expect(deletedStatus).toEqual([]);
  });
});

describe("issue authorization", () => {
  it("returns NOT_FOUND to non-members and FORBIDDEN to viewers without write access", async () => {
    const owner = await createUser({ email: "authz-owner@example.com" });
    const outsider = await createUser({ email: "authz-outsider@example.com" });
    const viewer = await createUser({ email: "authz-viewer@example.com" });

    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Private issue project",
        key: "PRIV",
        workflow: "simple",
        access: "private",
        creatorId: owner.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: owner.id,
        instanceAdmin: false,
        type: "task",
        title: "Private issue",
        statusId: todo.id,
      }),
    );

    const hidden = await captureError(() =>
      listIssues(db, {
        projectId: project.project.id,
        actorId: outsider.id,
        instanceAdmin: false,
      }),
    );
    expect(hidden.code).toBe("NOT_FOUND");

    const hiddenDetail = await captureError(() =>
      getIssueDetail(db, {
        issueId: issue.id,
        actorId: outsider.id,
        instanceAdmin: false,
      }),
    );
    expect(hiddenDetail.code).toBe("NOT_FOUND");

    await db.insert(memberships).values({
      id: newId(),
      userId: viewer.id,
      resourceType: "project",
      resourceId: project.project.id,
      role: "viewer",
    });

    const readable = await listIssues(db, {
      projectId: project.project.id,
      actorId: viewer.id,
      instanceAdmin: false,
    });
    expect(readable.items.map((item) => item.id)).toEqual([issue.id]);

    const forbidden = await captureError(() =>
      db.transaction((tx) =>
        updateIssue(tx, {
          issueId: issue.id,
          actorId: viewer.id,
          instanceAdmin: false,
          version: 1,
          title: "Viewer edit",
        }),
      ),
    );
    expect(forbidden.code).toBe("FORBIDDEN");

    const workflowForbidden = await captureError(() =>
      db.transaction((tx) =>
        createStatus(tx, {
          projectId: project.project.id,
          actorId: viewer.id,
          instanceAdmin: false,
          name: "Viewer status",
          category: "todo",
        }),
      ),
    );
    expect(workflowForbidden.code).toBe("FORBIDDEN");
  });

  it("hides project blocks links from outsiders", async () => {
    const owner = await createUser({ email: "links-owner@example.com" });
    const outsider = await createUser({ email: "links-outsider@example.com" });

    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Links project",
        key: "LNK",
        workflow: "simple",
        access: "private",
        creatorId: owner.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    const first = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: owner.id,
        instanceAdmin: false,
        type: "task",
        title: "First",
        statusId: todo.id,
      }),
    );
    const second = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: owner.id,
        instanceAdmin: false,
        type: "task",
        title: "Second",
        statusId: todo.id,
      }),
    );
    await db.transaction((tx) =>
      addIssueLink(tx, {
        sourceIssueId: first.id,
        targetIssueId: second.id,
        type: "blocks",
        actorId: owner.id,
        instanceAdmin: false,
      }),
    );

    const visible = await listProjectBlocksLinks(db, {
      projectId: project.project.id,
      actorId: owner.id,
      instanceAdmin: false,
    });
    expect(visible.map((link) => [link.sourceId, link.targetId])).toEqual([[first.id, second.id]]);

    const hidden = await captureError(() =>
      listProjectBlocksLinks(db, {
        projectId: project.project.id,
        actorId: outsider.id,
        instanceAdmin: false,
      }),
    );
    expect(hidden.code).toBe("NOT_FOUND");
  });
});

describe("ranks, sprints, and trash", () => {
  it("reorders issues with fractional ranks and supports sprint completion", async () => {
    const user = await createUser({ email: "board@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Board project",
        key: "BRD",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    const first = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "First",
        statusId: todo.id,
      }),
    );
    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Second",
        statusId: todo.id,
      }),
    );
    const third = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Third",
        statusId: todo.id,
      }),
    );

    const ranked = async () =>
      (
        await listIssues(db, {
          projectId: project.project.id,
          actorId: user.id,
          instanceAdmin: false,
          order: "rank",
          limit: 100,
        })
      ).items.map((issue) => issue.title);

    expect(await ranked()).toEqual(["First", "Second", "Third"]);

    await db.transaction((tx) =>
      moveIssue(tx, {
        issueId: third.id,
        toStatusId: todo.id,
        actorId: user.id,
        instanceAdmin: false,
        prevIssueId: null,
        nextIssueId: first.id,
      }),
    );
    expect(await ranked()).toEqual(["Third", "First", "Second"]);

    await expect(
      db.transaction((tx) =>
        createSprint(tx, {
          projectId: project.project.id,
          actorId: user.id,
          instanceAdmin: false,
          name: "Bad dates",
          startDate: "2026-02-10",
          endDate: "2026-02-01",
        }),
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", reason: "SPRINT_DATES" });

    const sprint = await db.transaction((tx) =>
      createSprint(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        name: "Sprint 1",
      }),
    );

    await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: first.id,
        actorId: user.id,
        instanceAdmin: false,
        version: 1,
        sprintId: sprint.id,
      }),
    );

    const started = await db.transaction((tx) =>
      startSprint(tx, {
        sprintId: sprint.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );
    expect(started.state).toBe("active");

    const completed = await db.transaction((tx) =>
      completeSprint(tx, {
        sprintId: sprint.id,
        actorId: user.id,
        instanceAdmin: false,
        destination: "backlog",
      }),
    );
    expect(completed.sprint?.state).toBe("closed");

    const [moved] = await db.select().from(issues).where(eq(issues.id, first.id));
    expect(moved?.sprintId).toBeNull();

    const snapshots = await db
      .select()
      .from(sprintDailyStats)
      .where(eq(sprintDailyStats.sprintId, sprint.id));
    expect(snapshots.length).toBeGreaterThanOrEqual(1);
  });

  it("lists and restores soft-deleted issues", async () => {
    const user = await createUser({ email: "trash@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Trash project",
        key: "TRSH",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Delete me",
        statusId: todo.id,
      }),
    );

    await db.transaction((tx) =>
      softDeleteIssue(tx, {
        issueId: issue.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const deleted = await listDeletedIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
    });
    expect(deleted.map((row) => row.id)).toContain(issue.id);

    await db.transaction((tx) =>
      restoreIssue(tx, {
        issueId: issue.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const restored = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
    });
    expect(restored.items.map((row) => row.id)).toContain(issue.id);
  });
});

describe("labels and bulk actions", () => {
  it("creates, updates, and deletes labels with issue-label cleanup", async () => {
    const user = await createUser({ email: "labels@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Label project",
        key: "LBL",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );

    const label = await db.transaction((tx) =>
      createLabel(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        name: "frontend",
      }),
    );
    expect(label?.name).toBe("frontend");

    const renamed = await db.transaction((tx) =>
      updateLabel(tx, {
        labelId: label.id,
        actorId: user.id,
        instanceAdmin: false,
        name: "ux",
      }),
    );
    expect(renamed?.name).toBe("ux");

    const todo = project.statuses.find((status) => status.name === "To Do");
    if (!todo) {
      throw new Error("Missing status");
    }

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Labelled issue",
        statusId: todo.id,
        labelIds: [label.id],
      }),
    );

    const detail = await getIssueDetail(db, {
      issueId: issue.id,
      actorId: user.id,
      instanceAdmin: false,
    });
    expect(detail.labels.map((item) => item.name)).toEqual(["ux"]);

    await db.transaction((tx) =>
      deleteLabel(tx, {
        labelId: label.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const afterDelete = await getIssueDetail(db, {
      issueId: issue.id,
      actorId: user.id,
      instanceAdmin: false,
    });
    expect(afterDelete.labels).toEqual([]);
  });

  it("bulk-updates priority, status, and deletes in one transaction", async () => {
    const user = await createUser({ email: "bulk@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Bulk project",
        key: "BULK",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");
    const inProgress = project.statuses.find((status) => status.name === "In Progress");

    if (!todo || !inProgress) {
      throw new Error("Missing statuses");
    }

    const created = await Promise.all(
      ["One", "Two", "Three"].map((title) =>
        db.transaction((tx) =>
          createIssue(tx, {
            projectId: project.project.id,
            actorId: user.id,
            instanceAdmin: false,
            type: "task",
            title,
            statusId: todo.id,
          }),
        ),
      ),
    );
    const ids = created.map((issue) => issue.id);

    await db.transaction((tx) =>
      bulkUpdateIssues(tx, {
        issueIds: ids,
        actorId: user.id,
        instanceAdmin: false,
        priority: "high",
      }),
    );

    const afterPriority = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      query: "priority:high",
      limit: 100,
    });
    expect(afterPriority.items).toHaveLength(3);

    await db.transaction((tx) =>
      bulkUpdateIssues(tx, {
        issueIds: ids,
        actorId: user.id,
        instanceAdmin: false,
        statusId: inProgress.id,
      }),
    );

    const afterStatus = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      query: 'status:"In Progress"',
      limit: 100,
    });
    expect(afterStatus.items).toHaveLength(3);

    await db.transaction((tx) =>
      bulkUpdateIssues(tx, {
        issueIds: ids,
        actorId: user.id,
        instanceAdmin: false,
        delete: true,
      }),
    );

    const afterDelete = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      limit: 100,
    });
    expect(afterDelete.items).toEqual([]);
  });
});

describe("issue sorting", () => {
  it("orders by key and priority on the server", async () => {
    const user = await createUser({ email: "sorting@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Sort project",
        key: "SORT",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    for (const [title, priority] of [
      ["Low", "low"],
      ["High", "high"],
      ["Medium", "medium"],
    ] as const) {
      await db.transaction((tx) =>
        createIssue(tx, {
          projectId: project.project.id,
          actorId: user.id,
          instanceAdmin: false,
          type: "task",
          title,
          statusId: todo.id,
          priority,
        }),
      );
    }

    const byPriority = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      sort: "priority",
      direction: "desc",
      limit: 100,
    });
    expect(byPriority.items.map((issue) => issue.title)).toEqual(["High", "Medium", "Low"]);

    const byKey = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      sort: "key",
      direction: "asc",
      limit: 100,
    });
    expect(byKey.items.map((issue) => issue.title)).toEqual(["Low", "High", "Medium"]);
  });
});

describe("permanent deletion and purge", () => {
  it("permanently deletes a trashed issue and purges old trash", async () => {
    const user = await createUser({ email: "purge@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Purge project",
        key: "PRG",
        workflow: "simple",
        access: "private",
        creatorId: user.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    const first = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Permanent delete",
        statusId: todo.id,
      }),
    );
    const second = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: user.id,
        instanceAdmin: false,
        type: "task",
        title: "Old trash",
        statusId: todo.id,
      }),
    );

    await db.transaction((tx) =>
      softDeleteIssue(tx, {
        issueId: first.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );
    await db.transaction((tx) =>
      softDeleteIssue(tx, {
        issueId: second.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    await db
      .update(issues)
      .set({ deletedAt: new Date(Date.now() - 40 * 86_400_000) })
      .where(eq(issues.id, second.id));

    await db.transaction((tx) =>
      permanentlyDeleteIssue(tx, {
        issueId: first.id,
        actorId: user.id,
        instanceAdmin: false,
      }),
    );

    const purged = await db.transaction((tx) =>
      purgeDeletedIssues(tx, { before: new Date(Date.now() - 30 * 86_400_000) }),
    );
    expect(purged).toBe(1);

    const remaining = await db.select().from(issues);
    expect(remaining.map((row) => row.id)).not.toContain(first.id);
    expect(remaining.map((row) => row.id)).not.toContain(second.id);
  });
});

describe("comments and notifications", () => {
  it("writes comments, watcher notifications, and enforces comment permissions", async () => {
    const owner = await createUser({ email: "comment-owner@example.com" });
    const editor = await createUser({ email: "comment-editor@example.com" });
    const outsider = await createUser({ email: "comment-outsider@example.com" });

    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Comment project",
        key: "CMT",
        workflow: "simple",
        access: "private",
        creatorId: owner.id,
      }),
    );
    const todo = project.statuses.find((status) => status.name === "To Do");

    if (!todo) {
      throw new Error("Missing status");
    }

    await db.insert(memberships).values({
      id: newId(),
      userId: editor.id,
      resourceType: "project",
      resourceId: project.project.id,
      role: "editor",
    });

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.project.id,
        actorId: owner.id,
        instanceAdmin: false,
        type: "task",
        title: "Discuss this",
        statusId: todo.id,
      }),
    );

    const comment = await db.transaction((tx) =>
      createComment(tx, {
        issueId: issue.id,
        actorId: editor.id,
        instanceAdmin: false,
        bodyText: "First comment 請求書",
        body: {
          type: "doc",
          content: [
            {
              type: "paragraph",
              content: [
                { type: "text", text: "Hi " },
                { type: "mention", attrs: { id: owner.id, label: "Owner" } },
                { type: "text", text: " see " },
                { type: "issueReference", attrs: { issueId: issue.id, key: "CMT-1" } },
              ],
            },
          ],
        },
      }),
    );

    const byOwner = await listComments(db, {
      issueId: issue.id,
      actorId: owner.id,
      instanceAdmin: false,
    });
    expect(byOwner).toHaveLength(1);
    expect(byOwner[0]?.bodyText).toBe("Hi @Owner see CMT-1");
    expect(byOwner[0]?.canEdit).toBe(false);

    const links = await db.select().from(entityLinks).where(eq(entityLinks.sourceId, comment.id));
    expect(links.map((link) => link.targetType).sort()).toEqual(["issue", "user"]);

    const ownerNotifications = await listNotifications(db, { userId: owner.id });
    expect(ownerNotifications.some((row) => row.type === "comment_added")).toBe(true);
    expect(await unreadNotificationCount(db, owner.id)).toBeGreaterThan(0);

    const editorForbidden = await captureError(() =>
      db.transaction((tx) =>
        updateComment(tx, {
          commentId: comment.id,
          actorId: owner.id,
          instanceAdmin: false,
          bodyText: "Owner edit",
        }),
      ),
    );
    expect(editorForbidden.code).toBe("FORBIDDEN");

    const edited = await db.transaction((tx) =>
      updateComment(tx, {
        commentId: comment.id,
        actorId: editor.id,
        instanceAdmin: false,
        bodyText: "Edited comment",
      }),
    );
    expect(edited?.bodyText).toBe("Edited comment");

    const hidden = await captureError(() =>
      listComments(db, {
        issueId: issue.id,
        actorId: outsider.id,
        instanceAdmin: false,
      }),
    );
    expect(hidden.code).toBe("NOT_FOUND");

    await db.transaction((tx) =>
      deleteComment(tx, {
        commentId: comment.id,
        actorId: owner.id,
        instanceAdmin: false,
      }),
    );
    const afterDelete = await listComments(db, {
      issueId: issue.id,
      actorId: owner.id,
      instanceAdmin: false,
    });
    expect(afterDelete[0]?.deletedAt).not.toBeNull();

    const hiddenWatch = await captureError(() =>
      db.transaction((tx) =>
        watchIssue(tx, {
          issueId: issue.id,
          actorId: outsider.id,
          instanceAdmin: false,
        }),
      ),
    );
    expect(hiddenWatch.code).toBe("NOT_FOUND");

    await db.transaction((tx) =>
      watchIssue(tx, {
        issueId: issue.id,
        actorId: editor.id,
        instanceAdmin: false,
      }),
    );
    expect(
      await getWatchState(db, {
        issueId: issue.id,
        actorId: editor.id,
        instanceAdmin: false,
      }),
    ).toBe(true);

    await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: issue.id,
        actorId: owner.id,
        instanceAdmin: false,
        version: 1,
        assigneeId: editor.id,
      }),
    );

    const assigned = await listNotifications(db, { userId: editor.id });
    expect(assigned.some((row) => row.type === "issue_assigned")).toBe(true);

    const first = assigned[0];
    if (first) {
      await db.transaction((tx) =>
        markNotificationRead(tx, { notificationId: first.id, userId: editor.id }),
      );
    }
    await db.transaction((tx) => markAllNotificationsRead(tx, editor.id));
    expect(await unreadNotificationCount(db, editor.id)).toBe(0);
  });

  it("paginates rank-ordered issues without duplicates", async () => {
    const user = await createUser({ email: "paging@example.com" });
    const project = await db.transaction((tx) =>
      createProject(tx, {
        name: "Paging project",
        key: "PAGE",
        access: "private",
        creatorId: user.id,
      }),
    );
    const statusId = project.statuses.find((status) => status.isInitial)?.id;
    if (!statusId) {
      throw new Error("Initial status missing");
    }

    await db.transaction(async (tx) => {
      for (let index = 0; index < 105; index += 1) {
        await createIssue(tx, {
          projectId: project.project.id,
          actorId: user.id,
          instanceAdmin: false,
          type: "task",
          title: `Paged issue ${index}`,
          statusId,
        });
      }
    });

    const first = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      limit: 100,
      order: "rank",
    });
    expect(first.items).toHaveLength(100);
    expect(first.nextCursor?.kind).toBe("rank");

    const second = await listIssues(db, {
      projectId: project.project.id,
      actorId: user.id,
      instanceAdmin: false,
      limit: 100,
      order: "rank",
      cursor: first.nextCursor,
    });
    expect(second.items).toHaveLength(5);
    expect(second.nextCursor).toBeNull();

    const ids = new Set([...first.items, ...second.items].map((issue) => issue.id));
    expect(ids.size).toBe(105);
  });
});
