import { createDatabase, type Database, memberships, pages, type Sql, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AppError,
  createPage,
  createSpace,
  deletePage,
  isAppError,
  listDeletedPages,
  listPages,
  listPageVersions,
  listSpaces,
  movePage,
  newId,
  permanentlyDeletePage,
  restorePage,
  restorePageVersion,
  snapshotPage,
  updatePage,
} from "./index";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: Sql;

async function createUser(input: {
  email: string;
  name?: string;
  isAdmin?: boolean;
}): Promise<{ id: string; email: string }> {
  const [user] = await db
    .insert(users)
    .values({
      id: newId(),
      email: input.email,
      name: input.name ?? "Test Person",
      status: "active",
      isAdmin: input.isAdmin ?? false,
    })
    .returning({ id: users.id, email: users.email });

  if (!user) {
    throw new Error("Could not create the test user");
  }

  return user;
}

async function addMember(userId: string, resourceId: string, role: "viewer" | "editor" | "admin") {
  await db.insert(memberships).values({
    id: newId(),
    userId,
    resourceType: "space",
    resourceId,
    role,
  });
}

function access(userId: string, instanceAdmin = false) {
  return { actorId: userId, instanceAdmin };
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
  await sql`truncate table memberships, spaces, pages, page_versions, users cascade`;
});

describe("spaces", () => {
  it("grants the creator admin and hides private spaces from non-members", async () => {
    const creator = await createUser({ email: "creator@example.com" });
    const outsider = await createUser({ email: "outsider@example.com" });

    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "docs",
        name: "Docs",
        defaultRole: null,
        creatorId: creator.id,
      }),
    );

    const [membership] = await db
      .select()
      .from(memberships)
      .where(
        and(
          eq(memberships.userId, creator.id),
          eq(memberships.resourceType, "space"),
          eq(memberships.resourceId, space.id),
        ),
      );

    expect(membership?.role).toBe("admin");

    const creatorSpaces = await listSpaces(db, {
      userId: creator.id,
      instanceAdmin: false,
    });
    expect(creatorSpaces.map((row) => row.id)).toEqual([space.id]);

    const outsiderSpaces = await listSpaces(db, {
      userId: outsider.id,
      instanceAdmin: false,
    });
    expect(outsiderSpaces).toHaveLength(0);

    const outsiderError = await captureError(() =>
      listPages(db, { spaceId: space.id, ...access(outsider.id) }),
    );
    expect(outsiderError.code).toBe("NOT_FOUND");
  });

  it("lets a default viewer read pages but not create them", async () => {
    const creator = await createUser({ email: "creator@example.com" });
    const viewer = await createUser({ email: "viewer@example.com" });

    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "hand",
        name: "Handbook",
        defaultRole: "viewer",
        creatorId: creator.id,
      }),
    );

    await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        title: "Welcome",
        ...access(creator.id),
      }),
    );

    const visible = await listPages(db, { spaceId: space.id, ...access(viewer.id) });
    expect(visible).toHaveLength(1);

    const error = await captureError(() =>
      db.transaction((tx) =>
        createPage(tx, { spaceId: space.id, title: "Nope", ...access(viewer.id) }),
      ),
    );
    expect(error.code).toBe("FORBIDDEN");
  });
});

describe("page tree", () => {
  async function setupSpace() {
    const admin = await createUser({ email: "admin@example.com" });
    const editor = await createUser({ email: "editor@example.com" });
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "eng",
        name: "Engineering",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );
    await addMember(editor.id, space.id, "editor");
    return { admin, editor, space };
  }

  it("rejects moving a page under its own descendant", async () => {
    const { editor, space } = await setupSpace();
    const parent = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Parent", ...access(editor.id) }),
    );
    const child = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        parentId: parent.id,
        title: "Child",
        ...access(editor.id),
      }),
    );

    const error = await captureError(() =>
      db.transaction((tx) =>
        movePage(tx, {
          pageId: parent.id,
          parentId: child.id,
          ...access(editor.id),
        }),
      ),
    );

    expect(error).toBeInstanceOf(AppError);
    expect(error.reason).toBe("PAGE_CYCLE");
  });

  it("restores a deleted parent with its descendants and original order", async () => {
    const { admin, editor, space } = await setupSpace();
    const parent = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Parent", ...access(editor.id) }),
    );
    const first = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        parentId: parent.id,
        title: "First",
        ...access(editor.id),
      }),
    );
    const second = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        parentId: parent.id,
        title: "Second",
        ...access(editor.id),
      }),
    );

    await db.transaction((tx) => deletePage(tx, { pageId: parent.id, ...access(editor.id) }));

    expect(await listPages(db, { spaceId: space.id, ...access(editor.id) })).toHaveLength(0);

    const trashed = await listDeletedPages(db, {
      spaceId: space.id,
      ...access(admin.id),
    });
    expect(trashed.map((row) => row.id).sort()).toEqual([first.id, parent.id, second.id].sort());

    await db.transaction((tx) => restorePage(tx, { pageId: parent.id, ...access(admin.id) }));

    const restored = await listPages(db, { spaceId: space.id, ...access(editor.id) });
    expect(restored.map((row) => row.id).sort()).toEqual([first.id, parent.id, second.id].sort());
    expect(restored.filter((row) => row.parentId === parent.id).map((row) => row.id)).toEqual([
      first.id,
      second.id,
    ]);
  });

  it("moves a subtree to another space only when the destination allows it", async () => {
    const { admin, editor, space } = await setupSpace();
    const destination = await db.transaction((tx) =>
      createSpace(tx, {
        key: "kb",
        name: "Knowledge",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );
    const parent = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Parent", ...access(editor.id) }),
    );
    const child = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        parentId: parent.id,
        title: "Child",
        ...access(editor.id),
      }),
    );

    const denied = await captureError(() =>
      db.transaction((tx) =>
        movePage(tx, {
          pageId: parent.id,
          parentId: null,
          spaceId: destination.id,
          ...access(editor.id),
        }),
      ),
    );
    expect(denied.code).toBe("NOT_FOUND");

    await addMember(editor.id, destination.id, "editor");
    await db.transaction((tx) =>
      movePage(tx, {
        pageId: parent.id,
        parentId: null,
        spaceId: destination.id,
        ...access(editor.id),
      }),
    );

    const moved = await db
      .select({ id: pages.id, spaceId: pages.spaceId })
      .from(pages)
      .where(eq(pages.id, child.id));
    expect(moved[0]?.spaceId).toBe(destination.id);
  });
});

describe("page versions", () => {
  async function setupPage() {
    const admin = await createUser({ email: "admin@example.com" });
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "kb",
        name: "Knowledge",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );
    const page = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Draft", ...access(admin.id) }),
    );
    return { admin, space, page };
  }

  it("rejects a stale save and snapshots at most once per version", async () => {
    const { admin, page } = await setupPage();

    const saved = await db.transaction((tx) =>
      updatePage(tx, {
        pageId: page.id,
        version: page.version,
        title: "First edit",
        ...access(admin.id),
      }),
    );

    const conflict = await captureError(() =>
      db.transaction((tx) =>
        updatePage(tx, {
          pageId: page.id,
          version: page.version,
          title: "Stale edit",
          ...access(admin.id),
        }),
      ),
    );
    expect(conflict.code).toBe("CONFLICT");

    const snapshot = await db.transaction((tx) =>
      snapshotPage(tx, { pageId: page.id, ...access(admin.id) }),
    );
    const duplicate = await db.transaction((tx) =>
      snapshotPage(tx, { pageId: page.id, ...access(admin.id) }),
    );

    expect(snapshot?.version).toBe(saved.version);
    expect(duplicate).toBeNull();

    const versions = await listPageVersions(db, { pageId: page.id, ...access(admin.id) });
    expect(versions).toHaveLength(1);
  });

  it("restores an old version as a new version without losing the current one", async () => {
    const { admin, page } = await setupPage();

    const first = await db.transaction((tx) =>
      updatePage(tx, {
        pageId: page.id,
        version: page.version,
        title: "Version two",
        ...access(admin.id),
      }),
    );
    await db.transaction((tx) => snapshotPage(tx, { pageId: page.id, ...access(admin.id) }));
    const second = await db.transaction((tx) =>
      updatePage(tx, {
        pageId: page.id,
        version: first.version,
        title: "Version three",
        ...access(admin.id),
      }),
    );

    const restored = await db.transaction((tx) =>
      restorePageVersion(tx, {
        pageId: page.id,
        version: first.version,
        ...access(admin.id),
      }),
    );

    expect(restored.version).toBe(second.version + 1);
    expect(restored.title).toBe("Version two");

    const versions = await listPageVersions(db, { pageId: page.id, ...access(admin.id) });
    expect(versions.map((row) => row.version)).toEqual([first.version, second.version]);
  });

  it("lets only admins permanently delete a trashed page", async () => {
    const { admin, page } = await setupPage();
    const editor = await createUser({ email: "editor@example.com" });
    const [spaceRow] = await db.select().from(pages).where(eq(pages.id, page.id));
    if (!spaceRow) throw new Error("Page missing");
    await addMember(editor.id, spaceRow.spaceId, "editor");

    await db.transaction((tx) => deletePage(tx, { pageId: page.id, ...access(editor.id) }));

    const denied = await captureError(() =>
      db.transaction((tx) => permanentlyDeletePage(tx, { pageId: page.id, ...access(editor.id) })),
    );
    expect(denied.code).toBe("FORBIDDEN");

    await db.transaction((tx) =>
      permanentlyDeletePage(tx, { pageId: page.id, ...access(admin.id) }),
    );

    const remaining = await db.select().from(pages).where(eq(pages.id, page.id));
    expect(remaining).toHaveLength(0);
  });
});
