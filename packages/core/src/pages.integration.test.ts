import { createDatabase, type Database, memberships, pages, type Sql, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  AppError,
  addSpaceMember,
  createAttachment,
  createPage,
  createPageComment,
  createSpace,
  defaultNotificationPreferences,
  deletePage,
  deletePageComment,
  isAppError,
  listAttachmentsForPages,
  listDeletedPages,
  listNotifications,
  listPageAttachments,
  listPageBacklinks,
  listPageComments,
  listPages,
  listPageVersions,
  listSpaces,
  movePage,
  newId,
  permanentlyDeletePage,
  removeSpaceMember,
  restorePage,
  restorePageVersion,
  setPageCommentResolved,
  setSpaceArchived,
  snapshotPage,
  unreadNotificationCount,
  updateNotificationPreferences,
  updatePage,
  updateSpace,
  updateSpaceMember,
  watchPage,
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

  it("updates, archives, and protects the last space admin", async () => {
    const admin = await createUser({ email: "admin@example.com" });
    const editor = await createUser({ email: "editor@example.com" });
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "ops",
        name: "Operations",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );
    await db.transaction((tx) =>
      addSpaceMember(tx, {
        spaceId: space.id,
        userId: editor.id,
        role: "editor",
        actorId: admin.id,
        instanceAdmin: false,
      }),
    );

    const denied = await captureError(() =>
      db.transaction((tx) =>
        updateSpace(tx, {
          spaceId: space.id,
          name: "Hijacked",
          ...access(editor.id),
        }),
      ),
    );
    expect(denied.code).toBe("FORBIDDEN");

    const updated = await db.transaction((tx) =>
      updateSpace(tx, {
        spaceId: space.id,
        name: "Operations handbook",
        defaultRole: "viewer",
        ...access(admin.id),
      }),
    );
    expect(updated?.name).toBe("Operations handbook");
    expect(updated?.defaultRole).toBe("viewer");

    const lastAdmin = await captureError(() =>
      db.transaction((tx) =>
        updateSpaceMember(tx, {
          spaceId: space.id,
          userId: admin.id,
          role: "editor",
          ...access(admin.id),
        }),
      ),
    );
    expect(lastAdmin.reason).toBe("LAST_ADMIN");

    const removeLast = await captureError(() =>
      db.transaction((tx) =>
        removeSpaceMember(tx, {
          spaceId: space.id,
          userId: admin.id,
          ...access(admin.id),
        }),
      ),
    );
    expect(removeLast.reason).toBe("LAST_ADMIN");

    await db.transaction((tx) =>
      updateSpaceMember(tx, {
        spaceId: space.id,
        userId: editor.id,
        role: "admin",
        ...access(admin.id),
      }),
    );
    await db.transaction((tx) =>
      updateSpaceMember(tx, {
        spaceId: space.id,
        userId: admin.id,
        role: "editor",
        ...access(admin.id),
      }),
    );

    await db.transaction((tx) =>
      setSpaceArchived(tx, { spaceId: space.id, archived: true, ...access(editor.id) }),
    );
    expect(await listSpaces(db, { userId: admin.id, instanceAdmin: false })).toHaveLength(0);

    await db.transaction((tx) =>
      setSpaceArchived(tx, { spaceId: space.id, archived: false, ...access(editor.id) }),
    );
    expect(await listSpaces(db, { userId: admin.id, instanceAdmin: false })).toHaveLength(1);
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

  it("stores page attachments and hides them from users without access", async () => {
    const { admin, editor, space } = await setupSpace();
    const page = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Files", ...access(admin.id) }),
    );
    await db.transaction((tx) =>
      createAttachment(tx, {
        pageId: page.id,
        uploaderId: admin.id,
        filename: "設計-日本語.txt",
        mime: "text/plain",
        size: 5,
        storageKey: "2026/12/attachment",
        sha256: new Uint8Array(32),
      }),
    );

    const visible = await listPageAttachments(db, {
      pageId: page.id,
      ...access(editor.id),
    });
    expect(visible.map((row) => row.filename)).toEqual(["設計-日本語.txt"]);

    const batch = await listAttachmentsForPages(db, [page.id]);
    expect(batch).toHaveLength(1);

    const outsider = await createUser({ email: "outsider@example.com" });
    const denied = await captureError(() =>
      listPageAttachments(db, { pageId: page.id, ...access(outsider.id) }),
    );
    expect(denied.code).toBe("NOT_FOUND");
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

  it("lists backlinks only from pages the actor can see", async () => {
    const { admin, editor, space } = await setupSpace();
    const target = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Target", ...access(editor.id) }),
    );
    const source = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Source", ...access(editor.id) }),
    );
    const privateSpace = await db.transaction((tx) =>
      createSpace(tx, {
        key: "secret",
        name: "Secret",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );
    const privateSource = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: privateSpace.id,
        title: "Private source",
        ...access(admin.id),
      }),
    );

    const linkedDoc = (pageId: string, title: string) => ({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "pageLink", attrs: { pageId, title } }],
        },
      ],
    });

    await db.transaction((tx) =>
      updatePage(tx, {
        pageId: source.id,
        version: source.version,
        body: linkedDoc(target.id, target.title),
        ...access(editor.id),
      }),
    );
    await db.transaction((tx) =>
      updatePage(tx, {
        pageId: privateSource.id,
        version: privateSource.version,
        body: linkedDoc(target.id, target.title),
        ...access(admin.id),
      }),
    );

    const visible = await listPageBacklinks(db, {
      pageId: target.id,
      ...access(editor.id),
    });
    expect(visible.map((row) => row.id)).toEqual([source.id]);

    const all = await listPageBacklinks(db, {
      pageId: target.id,
      ...access(admin.id, true),
    });
    expect(all.map((row) => row.id).sort()).toEqual([source.id, privateSource.id].sort());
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

  it("notifies page watchers on snapshot without notifying the actor", async () => {
    const { admin, space, page } = await setupPage();
    const watcher = await createUser({ email: "watcher@example.com" });

    await db.transaction((tx) =>
      addSpaceMember(tx, {
        spaceId: space.id,
        userId: watcher.id,
        role: "viewer",
        ...access(admin.id),
      }),
    );

    await db.transaction((tx) =>
      watchPage(tx, { pageId: page.id, watching: true, ...access(watcher.id) }),
    );
    await db.transaction((tx) => snapshotPage(tx, { pageId: page.id, ...access(admin.id) }));

    const watcherRows = await listNotifications(db, { userId: watcher.id });
    expect(watcherRows).toHaveLength(1);
    expect(watcherRows[0]?.type).toBe("page.edited");
    expect(watcherRows[0]?.pageId).toBe(page.id);
    expect(watcherRows[0]?.pageTitle).toBe("Draft");

    const actorRows = await listNotifications(db, { userId: admin.id });
    expect(actorRows).toHaveLength(0);
  });

  it("hides in-app notifications for events turned off", async () => {
    const { admin, space, page } = await setupPage();
    const watcher = await createUser({ email: "prefs@example.com" });
    await db.transaction((tx) =>
      addSpaceMember(tx, {
        spaceId: space.id,
        userId: watcher.id,
        role: "viewer",
        ...access(admin.id),
      }),
    );
    await db.transaction((tx) =>
      watchPage(tx, { pageId: page.id, watching: true, ...access(watcher.id) }),
    );

    const preferences = defaultNotificationPreferences();
    preferences.pageEdited = { inApp: false, email: "digest" };
    await db.transaction((tx) =>
      updateNotificationPreferences(tx, { userId: watcher.id, preferences }),
    );

    await db.transaction((tx) => snapshotPage(tx, { pageId: page.id, ...access(admin.id) }));

    expect(await listNotifications(db, { userId: watcher.id })).toHaveLength(0);
    expect(await unreadNotificationCount(db, watcher.id)).toBe(0);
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

describe("page comments", () => {
  async function setup() {
    const admin = await createUser({ email: "admin@example.com" });
    const editor = await createUser({ email: "editor@example.com" });
    const viewer = await createUser({ email: "viewer@example.com" });
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "kb",
        name: "Knowledge",
        defaultRole: null,
        creatorId: admin.id,
      }),
    );
    await addMember(editor.id, space.id, "editor");
    await addMember(viewer.id, space.id, "viewer");
    const page = await db.transaction((tx) =>
      createPage(tx, { spaceId: space.id, title: "Discuss", ...access(admin.id) }),
    );
    return { admin, editor, viewer, space, page };
  }

  it("allows one-level replies and resolve without leaking to outsiders", async () => {
    const { admin, editor, viewer, page } = await setup();
    const outsider = await createUser({ email: "outsider@example.com" });

    const root = await db.transaction((tx) =>
      createPageComment(tx, {
        pageId: page.id,
        bodyText: "Please review 日本語",
        ...access(editor.id),
      }),
    );
    const reply = await db.transaction((tx) =>
      createPageComment(tx, {
        pageId: page.id,
        bodyText: "Looks good",
        parentCommentId: root.id,
        ...access(editor.id),
      }),
    );

    const nested = await captureError(() =>
      db.transaction((tx) =>
        createPageComment(tx, {
          pageId: page.id,
          bodyText: "Too deep",
          parentCommentId: reply.id,
          ...access(editor.id),
        }),
      ),
    );
    expect(nested.code).toBe("BAD_REQUEST");

    const viewerDenied = await captureError(() =>
      db.transaction((tx) =>
        createPageComment(tx, {
          pageId: page.id,
          bodyText: "Viewer cannot comment",
          ...access(viewer.id),
        }),
      ),
    );
    expect(viewerDenied.code).toBe("FORBIDDEN");

    const outsiderDenied = await captureError(() =>
      listPageComments(db, { pageId: page.id, ...access(outsider.id) }),
    );
    expect(outsiderDenied.code).toBe("NOT_FOUND");

    const resolved = await db.transaction((tx) =>
      setPageCommentResolved(tx, {
        commentId: root.id,
        resolved: true,
        ...access(editor.id),
      }),
    );
    expect(resolved?.resolvedAt).not.toBeNull();

    const rows = await listPageComments(db, { pageId: page.id, ...access(viewer.id) });
    expect(rows.map((row) => row.id).sort()).toEqual([root.id, reply.id].sort());

    await db.transaction((tx) =>
      deletePageComment(tx, { commentId: reply.id, ...access(admin.id) }),
    );
    const afterDelete = await listPageComments(db, { pageId: page.id, ...access(admin.id) });
    expect(afterDelete.find((row) => row.id === reply.id)?.bodyText).toBe("");
  });
});
