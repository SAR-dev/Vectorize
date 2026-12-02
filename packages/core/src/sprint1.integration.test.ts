import {
  createDatabase,
  type Database,
  issueEvents,
  issues,
  loginTokens,
  memberships,
  projects,
  type Sql,
  transitions,
  users,
} from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { and, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  type AuthSettings,
  isAppError,
  listProjects,
  listSessions,
  newId,
  peekLoginToken,
  requestLogin,
  resolveSession,
  revokeAllSessions,
  transitionIssue,
  verifyLoginCode,
  verifyLoginToken,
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

async function createIssue(input: {
  projectId: string;
  statusId: string;
  reporterId: string;
  number?: number;
}) {
  const [issue] = await db
    .insert(issues)
    .values({
      id: newId(),
      projectId: input.projectId,
      number: input.number ?? 1,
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

  it("self-registers allowed domains and bootstraps the first admin", async () => {
    const domainSettings = { allowedEmailDomains: ["example.com"] };
    const issued = await request("new.person@example.com", domainSettings);
    expect(issued.eligible).toBe(true);

    const login = await verifyCode("new.person@example.com", issued.code, domainSettings);
    expect(login.ok).toBe(true);

    if (!login.ok) {
      throw new Error("Expected a session");
    }

    expect(login.session.user.isAdmin).toBe(false);
    expect(login.session.user.status).toBe("active");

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

    const issue = await createIssue({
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

    const issue = await createIssue({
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
