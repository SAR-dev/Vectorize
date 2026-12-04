import {
  comments,
  createDatabase,
  type Database,
  entityLinks,
  memberships,
  notifications,
  pages,
  pageVersions,
  users,
  watchers,
} from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createPage,
  createSpace,
  ensurePlaceholderUser,
  listPlaceholderUsers,
  mergePlaceholderUser,
  newId,
} from "./index";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

async function createRealUser() {
  const [user] = await db
    .insert(users)
    .values({ id: newId(), email: "real@example.com", name: "Real", status: "active" })
    .returning();
  if (!user) throw new Error("user missing");
  return user;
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
  sql = connection.sql;
}, 180_000);

afterAll(async () => {
  await sql?.end();
  await container?.stop();
});

beforeEach(async () => {
  await sql`truncate table entity_links, watchers, notifications, page_versions, comments, pages, spaces, memberships, users cascade`;
});

describe("placeholder users", () => {
  it("creates one placeholder per external id and merges every reference", async () => {
    const real = await createRealUser();
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "DOCS",
        name: "Docs",
        defaultRole: "viewer",
        creatorId: real.id,
      }),
    );
    const page = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        title: "Imported page",
        bodyText: "body",
        actorId: real.id,
        instanceAdmin: false,
      }),
    );

    const placeholder = await db.transaction((tx) =>
      ensurePlaceholderUser(tx, {
        source: "confluence",
        externalId: "account-1",
        name: "Confluence Author",
      }),
    );
    const same = await db.transaction((tx) =>
      ensurePlaceholderUser(tx, {
        source: "confluence",
        externalId: "account-1",
      }),
    );
    expect(same.id).toBe(placeholder.id);
    expect(placeholder.isPlaceholder).toBe(true);
    expect((await listPlaceholderUsers(db)).map((row) => row.id)).toEqual([placeholder.id]);

    const resourceId = space.id;
    await db.update(memberships).set({ role: "viewer" }).where(eq(memberships.userId, real.id));
    await db.insert(memberships).values({
      id: newId(),
      userId: placeholder.id,
      resourceType: "space",
      resourceId,
      role: "editor",
    });
    await db.delete(watchers).where(eq(watchers.pageId, page.id));
    await db.insert(watchers).values([
      { id: newId(), userId: placeholder.id, pageId: page.id },
      { id: newId(), userId: real.id, pageId: page.id },
    ]);
    await db.update(pages).set({ createdBy: placeholder.id }).where(eq(pages.id, page.id));
    await db.insert(pageVersions).values({
      id: newId(),
      pageId: page.id,
      version: 1,
      title: page.title,
      body: page.body,
      authorId: placeholder.id,
    });
    await db.insert(comments).values({
      id: newId(),
      pageId: page.id,
      authorId: placeholder.id,
      body: { type: "doc", content: [] },
      bodyText: "comment",
    });
    await db.insert(notifications).values({
      id: newId(),
      userId: placeholder.id,
      type: "page.edited",
      actorId: placeholder.id,
      pageId: page.id,
      payload: {},
    });
    await db.insert(entityLinks).values([
      {
        sourceType: "page",
        sourceId: page.id,
        targetType: "user",
        targetId: placeholder.id,
      },
      {
        sourceType: "page",
        sourceId: page.id,
        targetType: "user",
        targetId: real.id,
      },
    ]);

    await db.transaction((tx) =>
      mergePlaceholderUser(tx, { placeholderId: placeholder.id, realUserId: real.id }),
    );

    await expect(listPlaceholderUsers(db)).resolves.toEqual([]);
    const realMemberships = await db
      .select()
      .from(memberships)
      .where(eq(memberships.userId, real.id));
    expect(realMemberships).toHaveLength(1);
    expect(realMemberships[0]?.role).toBe("editor");

    const mergedPage = await db.select().from(pages).where(eq(pages.id, page.id));
    expect(mergedPage[0]?.createdBy).toBe(real.id);
    expect(
      (await db.select().from(pageVersions).where(eq(pageVersions.pageId, page.id)))[0]?.authorId,
    ).toBe(real.id);
    expect(
      (await db.select().from(comments).where(eq(comments.pageId, page.id)))[0]?.authorId,
    ).toBe(real.id);
    expect(await db.select().from(watchers).where(eq(watchers.pageId, page.id))).toHaveLength(1);
    expect(
      (await db.select().from(notifications).where(eq(notifications.pageId, page.id)))[0]?.userId,
    ).toBe(real.id);
    expect(
      await db.select().from(entityLinks).where(eq(entityLinks.sourceId, page.id)),
    ).toHaveLength(1);
  });

  it("rolls back every rewrite when the merge fails", async () => {
    const real = await createRealUser();
    const space = await db.transaction((tx) =>
      createSpace(tx, {
        key: "ROLL",
        name: "Rollback",
        defaultRole: "viewer",
        creatorId: real.id,
      }),
    );
    const page = await db.transaction((tx) =>
      createPage(tx, {
        spaceId: space.id,
        title: "Rollback page",
        bodyText: "body",
        actorId: real.id,
        instanceAdmin: false,
      }),
    );
    const placeholder = await db.transaction((tx) =>
      ensurePlaceholderUser(tx, {
        source: "confluence",
        externalId: "account-rollback",
        name: "Rollback Author",
      }),
    );

    await db.update(pages).set({ createdBy: placeholder.id }).where(eq(pages.id, page.id));
    await db.insert(comments).values({
      id: newId(),
      pageId: page.id,
      authorId: placeholder.id,
      body: { type: "doc", content: [] },
      bodyText: "comment",
    });
    await db.insert(memberships).values({
      id: newId(),
      userId: placeholder.id,
      resourceType: "space",
      resourceId: space.id,
      role: "editor",
    });

    // Force the final placeholder delete to fail after all rewrites have run.
    await sql`
      create or replace function vectorize_test_block_placeholder_delete()
      returns trigger language plpgsql as $$
      begin
        if old.is_placeholder then
          raise exception 'blocked placeholder delete';
        end if;
        return old;
      end $$;
    `;
    await sql`
      create trigger vectorize_test_block_placeholder_delete
      before delete on users
      for each row execute function vectorize_test_block_placeholder_delete();
    `;

    try {
      await expect(
        db.transaction((tx) =>
          mergePlaceholderUser(tx, { placeholderId: placeholder.id, realUserId: real.id }),
        ),
      ).rejects.toThrow(/delete from "users"/);

      const [stillThere] = await db.select().from(users).where(eq(users.id, placeholder.id));
      expect(stillThere?.isPlaceholder).toBe(true);

      const [unchangedPage] = await db.select().from(pages).where(eq(pages.id, page.id));
      expect(unchangedPage?.createdBy).toBe(placeholder.id);

      const [unchangedComment] = await db
        .select()
        .from(comments)
        .where(eq(comments.pageId, page.id));
      expect(unchangedComment?.authorId).toBe(placeholder.id);

      const placeholderMemberships = await db
        .select()
        .from(memberships)
        .where(eq(memberships.userId, placeholder.id));
      expect(placeholderMemberships).toHaveLength(1);
      expect(placeholderMemberships[0]?.role).toBe("editor");
    } finally {
      await sql`drop trigger if exists vectorize_test_block_placeholder_delete on users`;
      await sql`drop function if exists vectorize_test_block_placeholder_delete()`;
    }
  });
});
