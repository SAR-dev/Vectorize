import { createDatabase, type Database, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { sql as rawSql } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createIssue,
  createPage,
  createProject,
  createSpace,
  newId,
  reindexSearch,
  search,
  tokenizeForSearch,
} from "../index";

let container: StartedPostgreSqlContainer;
let db: Database;
let client: ReturnType<typeof createDatabase>["sql"];

async function createUser(email: string, isAdmin = false) {
  const [user] = await db
    .insert(users)
    .values({ id: newId(), email, name: "Search Person", status: "active", isAdmin })
    .returning();

  if (!user) {
    throw new Error("Could not create the test user");
  }

  return user;
}

function access(actorId: string, instanceAdmin = false) {
  return { actorId, instanceAdmin };
}

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:16-alpine")
    .withDatabase("app")
    .withUsername("app")
    .withPassword("app")
    .start();

  const connection = createDatabase(container.getConnectionUri(), { max: 5 });
  await runMigrations(container.getConnectionUri());
  db = connection.db;
  client = connection.sql;
}, 180_000);

afterAll(async () => {
  await client?.end();
  await container?.stop();
});

beforeEach(async () => {
  await client`truncate table memberships, spaces, pages, page_versions, issues, projects, users cascade`;
});

describe("search", () => {
  async function setup() {
    const admin = await createUser("admin@example.com");
    const { project, statuses } = await db.transaction((tx) =>
      createProject(tx, {
        name: "Search project",
        key: "SRCH",
        access: "edit",
        creatorId: admin.id,
      }),
    );
    const status = statuses.find((row) => row.isInitial) ?? statuses[0];
    if (!status) {
      throw new Error("Project has no status");
    }
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "DOCS",
        name: "Docs",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );

    const issue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.id,
        type: "task",
        title: "Onboarding running",
        bodyText: "システム設計書の更新を確認する。",
        statusId: status.id,
        ...access(admin.id),
      }),
    );
    const page = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        title: "システム設計書の更新",
        bodyText: "設計のメモと手順。",
        ...access(admin.id),
      }),
    );

    return { admin, project, status, space, issue, page };
  }

  it("finds Japanese fixtures with bigrams and rejects non-adjacent characters", async () => {
    const { admin, page } = await setup();

    for (const query of ["設計", "設計書", "システム設計", "システム", "ｼｽﾃﾑ"]) {
      const result = await search(db, { query, ...access(admin.id) });
      expect(
        result.items.some((item) => item.id === page.id),
        `query ${query} should find the page`,
      ).toBe(true);
    }

    const nonAdjacent = await search(db, { query: "設書", ...access(admin.id) });
    expect(nonAdjacent.items.some((item) => item.id === page.id)).toBe(false);
  });

  it("does not stem and prefix-matches a trailing Latin word", async () => {
    const { admin, issue, project, status } = await setup();
    await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.id,
        type: "task",
        title: "Run fast",
        statusId: status.id,
        ...access(admin.id),
      }),
    );

    const prefix = await search(db, { query: "onboard", ...access(admin.id) });
    expect(prefix.items.some((item) => item.id === issue.id)).toBe(true);

    const stemming = await search(db, { query: "running", ...access(admin.id) });
    expect(stemming.items.some((item) => item.id === issue.id)).toBe(true);
    expect(stemming.items.some((item) => item.title === "Run fast")).toBe(false);
  });

  it("supports issue-key lookup and one-character CJK title hints", async () => {
    const { admin, issue } = await setup();

    const byKey = await search(db, { query: issue.key, ...access(admin.id) });
    expect(byKey.items[0]?.id).toBe(issue.id);

    const oneChar = await search(db, { query: "設", ...access(admin.id) });
    expect(oneChar.oneCharacterCjk).toBe(true);
    expect(oneChar.items.some((item) => item.title.includes("設計"))).toBe(true);
  });

  it("never returns private resources to users without access", async () => {
    const { space, project, admin } = await setup();
    const outsider = await createUser("outsider@example.com");

    const privateProject = await db.transaction((tx) =>
      createProject(tx, {
        name: "Private",
        key: "PRIV",
        access: "private",
        creatorId: admin.id,
      }),
    );
    const privateStatus = privateProject.statuses[0];
    if (!privateStatus) {
      throw new Error("Private project has no status");
    }
    const privateIssue = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: privateProject.project.id,
        type: "task",
        title: "Secret design",
        statusId: privateStatus.id,
        ...access(admin.id),
      }),
    );

    await db.execute(rawSql`update projects set default_role = null where id = ${project.id}`);
    await db.execute(rawSql`update spaces set default_role = null where id = ${space.id}`);
    await db.execute(
      rawSql`delete from memberships where user_id = ${outsider.id} and resource_id in (${project.id}, ${space.id})`,
    );

    const result = await search(db, { query: "設計", ...access(outsider.id) });
    expect(result.items).toHaveLength(0);
    expect(result.nextOffset).toBeNull();

    const privateResult = await search(db, { query: "Secret", ...access(outsider.id) });
    expect(privateResult.items).toHaveLength(0);

    const adminResult = await search(db, { query: "Secret", ...access(admin.id) });
    expect(adminResult.items.some((item) => item.id === privateIssue.id)).toBe(true);
  });

  it("paginates without leaking a total count", async () => {
    const { admin, project, status } = await setup();

    for (let index = 0; index < 25; index += 1) {
      await db.transaction((tx) =>
        createIssue(tx, {
          projectId: project.id,
          type: "task",
          title: `Paging item ${index}`,
          statusId: status.id,
          ...access(admin.id),
        }),
      );
    }

    const first = await search(db, {
      query: "paging",
      limit: 10,
      offset: 0,
      ...access(admin.id),
    });
    const second = await search(db, {
      query: "paging",
      limit: 10,
      offset: 10,
      ...access(admin.id),
    });

    expect(first.items).toHaveLength(10);
    expect(first.nextOffset).toBe(10);
    expect(second.items).toHaveLength(10);
    expect(second.nextOffset).toBe(20);
    const firstIds = new Set(first.items.map((item) => item.id));
    expect(second.items.every((item) => !firstIds.has(item.id))).toBe(true);
  });

  it("rebuilds search columns idempotently", async () => {
    const { admin, page } = await setup();
    await db.execute(rawSql`update pages set search_title = '', search_body = ''`);

    const missing = await search(db, { query: "設計", ...access(admin.id) });
    expect(missing.items.some((item) => item.id === page.id)).toBe(false);

    const first = await reindexSearch(db, { batchSize: 2 });
    const second = await reindexSearch(db, { batchSize: 2 });
    expect(first.pages).toBe(1);
    expect(second.pages).toBe(1);
    expect(first.issues).toBe(1);
    expect(tokenizeForSearch("システム設計")).toBe("シス ステ テム ム設 設計");

    const found = await search(db, { query: "設計", ...access(admin.id) });
    expect(found.items.some((item) => item.id === page.id)).toBe(true);
  });
});
