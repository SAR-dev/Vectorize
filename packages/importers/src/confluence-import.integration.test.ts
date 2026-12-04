import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cancelImportRun, createImportRun, newId, updateImportRun } from "@app/core";
import { createDatabase, type Database, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { LocalStorage } from "@app/storage";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { executeConfluenceImport } from "./confluence-import";
import { FixtureConfluenceSource } from "./fixture-source";

const fixtureDirectory = fileURLToPath(new URL("../fixtures/confluence", import.meta.url));

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

async function createOwner() {
  const [user] = await db
    .insert(users)
    .values({ id: newId(), email: "owner@example.com", name: "Owner", status: "active" })
    .returning();
  if (!user) throw new Error("owner missing");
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
  await sql`truncate table import_items, import_secrets, import_runs, pages, page_versions, spaces, memberships, users cascade`;
});

describe("Confluence commit importer", () => {
  it("imports a fixture and is idempotent on the second run", async () => {
    const owner = await createOwner();
    const source = await FixtureConfluenceSource.load(fixtureDirectory);
    const storageRoot = await mkdtemp(path.join(tmpdir(), "vectorize-import-"));
    const storage = new LocalStorage(storageRoot);

    const first = await executeConfluenceImport(db, {
      source,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["DOCS"],
      ownerId: owner.id,
      storage,
    });
    const second = await executeConfluenceImport(db, {
      source,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["DOCS"],
      ownerId: owner.id,
      storage,
    });

    expect(first).toMatchObject({
      spaces: 1,
      pages: 4,
      comments: 2,
      versions: 3,
      attachments: 1,
      created: 11,
      updated: 0,
      skipped: 0,
      failed: 0,
    });
    expect(second).toMatchObject({
      spaces: 1,
      pages: 4,
      comments: 2,
      versions: 3,
      attachments: 1,
      created: 0,
      updated: 0,
      skipped: 11,
      failed: 0,
    });

    const [space] = await sql`select id, home_page_id from spaces where key = 'DOCS'`;
    expect(space?.home_page_id).toBeTruthy();

    const pages = (await sql`
      select id, title, parent_id, rank, body_text, deleted_at
      from pages
      where space_id = ${space?.id}
      order by rank
    `) as Array<{
      id: string;
      title: string;
      parent_id: string | null;
      rank: string;
      body_text: string;
      deleted_at: Date | null;
    }>;

    expect(pages).toHaveLength(4);
    const active = pages.filter((page) => !page.deleted_at);
    expect(active).toHaveLength(3);
    expect(pages.some((page) => page.title === "システム設計書の更新")).toBe(true);
    expect(pages.find((page) => page.title === "API 設計メモ")?.parent_id).toBe(
      pages.find((page) => page.title === "システム設計書の更新")?.id,
    );
    expect(pages.some((page) => page.title === "Archived migration notes" && page.deleted_at)).toBe(
      true,
    );

    const [secrets] = await sql`select count(*)::int as count from import_secrets`;
    expect(secrets?.count).toBe(0);

    const [uniquePages] = await sql`select count(distinct external_id)::int as count from pages`;
    expect(uniquePages?.count).toBe(4);

    const designPageId = pages.find((page) => page.title === "システム設計書の更新")?.id;
    if (!designPageId) {
      throw new Error("Design page missing");
    }
    const [designPageRow] = (await sql`
      select tags from pages where id = ${designPageId}
    `) as unknown as Array<{ tags: string[] | null }>;
    expect([...(designPageRow?.tags ?? [])].sort()).toEqual(["design", "v1"]);

    const welcomePageId = pages.find((page) => page.title === "Welcome to the imported space")?.id;
    if (!welcomePageId) {
      throw new Error("Welcome page missing");
    }
    const [welcomePageRow] = (await sql`
      select tags from pages where id = ${welcomePageId}
    `) as unknown as Array<{ tags: string[] | null }>;
    expect([...(welcomePageRow?.tags ?? [])].sort()).toEqual(["onboarding"]);

    const comments = (await sql`
      select id, parent_comment_id, author_id, body_text, external_id
      from comments
      where page_id = ${designPageId}
      order by created_at
    `) as unknown as Array<{
      id: string;
      parent_comment_id: string | null;
      author_id: string | null;
      body_text: string;
      external_id: string | null;
    }>;
    expect(comments).toHaveLength(2);
    expect(comments[0]?.body_text).toContain("設計レビュー");
    expect(comments[0]?.parent_comment_id).toBeNull();
    expect(comments[1]?.parent_comment_id).toBe(comments[0]?.id);
    expect(comments.every((comment) => comment.author_id)).toBe(true);

    const [placeholders] =
      await sql`select count(*)::int as count from users where is_placeholder = true`;
    expect(placeholders?.count).toBe(2);

    const versions = (await sql`
      select version, author_id
      from page_versions
      where page_id = ${designPageId}
      order by version
    `) as unknown as Array<{ version: number; author_id: string | null }>;
    expect(versions.map((version) => version.version)).toEqual([1, 2, 3]);
    expect(versions.every((version) => version.author_id)).toBe(true);

    const [attachment] = (await sql`
      select id, filename, storage_key, size
      from attachments
      where page_id = ${designPageId}
    `) as unknown as Array<{ id: string; filename: string; storage_key: string; size: number }>;
    expect(attachment?.filename).toBe("設計メモ.txt");
    expect(Number(attachment?.size)).toBe(25);
    const stored = await readFile(path.join(storageRoot, attachment?.storage_key ?? ""));
    expect(stored.toString("utf8")).toBe("Vectorize import fixture.");

    const [designBody] = (await sql`
      select body from pages where id = ${designPageId}
    `) as unknown as Array<{ body: unknown }>;
    expect(JSON.stringify(designBody?.body)).toContain(attachment?.id ?? "missing-attachment");

    // A2: rerun should preserve page ranks for confluence_cloud pages
    const ranksBefore = (await sql`
      select external_id, rank from pages where external_source = 'confluence_cloud' and external_id is not null order by external_id
    `) as unknown as Array<{ external_id: string; rank: string }>;
    const run2 = await db.transaction((tx) =>
      createImportRun(tx, {
        source: "confluence_cloud",
        dryRun: false,
        config: { baseUrl: "https://example.atlassian.net", spaceKeys: ["DOCS"] },
        startedBy: owner.id,
      }),
    );
    await db.transaction((tx) => updateImportRun(tx, { runId: run2.id, status: "failed" }));
    const resumed = await executeConfluenceImport(db, {
      source: await FixtureConfluenceSource.load(fixtureDirectory),
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["DOCS"],
      ownerId: owner.id,
      resumeRunId: run2.id,
    });
    expect(resumed.cancelled).toBe(false);
    const ranksAfter = (await sql`
      select external_id, rank from pages where external_source = 'confluence_cloud' and external_id is not null order by external_id
    `) as unknown as Array<{ external_id: string; rank: string }>;
    expect(ranksAfter).toEqual(ranksBefore);

    await rm(storageRoot, { recursive: true, force: true });
  });

  it("orders the page tree and roots pages whose parent was not imported", async () => {
    const owner = await createOwner();
    const page = (
      id: string,
      title: string,
      parentId: string | null,
    ): {
      id: string;
      title: string;
      spaceId: string;
      parentId: string | null;
      status: string;
      body: { storage: { value: string } };
      version: { number: number; createdAt: string };
    } => ({
      id,
      title,
      spaceId: "space-tree",
      parentId,
      status: "current",
      body: { storage: { value: `<p>${title}</p>` } },
      version: { number: 1, createdAt: "2026-01-01T00:00:00.000Z" },
    });
    // Deliberately shuffled: traversal must derive root -> child -> grandchild order.
    const source = new FixtureConfluenceSource({
      spaces: [{ id: "space-tree", key: "TREE", name: "Tree", status: "current" }],
      pages: [
        page("p-grandchild", "Grandchild", "p-child"),
        page("p-orphan", "Orphaned page", "p-missing"),
        page("p-child", "Child", "p-root"),
        page("p-root", "Root", null),
      ],
      comments: [],
      versions: [],
      attachments: [],
    });

    const result = await executeConfluenceImport(db, {
      source,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["TREE"],
      ownerId: owner.id,
    });

    expect(result.spaces).toBe(1);
    expect(result.pages).toBe(4);
    // One space plus four pages were created.
    expect(result.created).toBe(5);
    expect(
      result.warnings.some((warning) =>
        warning.includes(
          "Orphaned page was placed at the root because its parent was not imported",
        ),
      ),
    ).toBe(true);

    const rows = (await sql`
      select id, title, parent_id from pages order by title
    `) as unknown as Array<{ id: string; title: string; parent_id: string | null }>;
    const byTitle = new Map(rows.map((row) => [row.title, row]));
    expect(rows).toHaveLength(4);
    expect(byTitle.get("Root")?.parent_id).toBeNull();
    expect(byTitle.get("Child")?.parent_id).toBe(byTitle.get("Root")?.id);
    expect(byTitle.get("Grandchild")?.parent_id).toBe(byTitle.get("Child")?.id);
    expect(byTitle.get("Orphaned page")?.parent_id).toBeNull();
  });

  it("keeps only the 50 most recent versions when the source has more", async () => {
    const owner = await createOwner();
    const versions = Array.from({ length: 60 }, (_, index) => ({
      pageId: "p-history",
      number: index + 1,
      createdAt: `2026-01-${String((index % 28) + 1).padStart(2, "0")}T00:00:00.000Z`,
      body: { storage: { value: `<p>Version ${index + 1}</p>` } },
    }));
    const source = new FixtureConfluenceSource({
      spaces: [{ id: "space-history", key: "HIST", name: "History", status: "current" }],
      pages: [
        {
          id: "p-history",
          title: "History page",
          spaceId: "space-history",
          parentId: null,
          status: "current",
          body: { storage: { value: "<p>Latest</p>" } },
          version: { number: 60, createdAt: versions[59]?.createdAt },
        },
      ],
      comments: [],
      versions,
      attachments: [],
    });

    const result = await executeConfluenceImport(db, {
      source,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["HIST"],
      ownerId: owner.id,
    });

    expect(result.pages).toBe(1);
    expect(result.versions).toBe(50);

    const [page] = (await sql`
      select id from pages where external_source = 'confluence_cloud' and external_id = 'p-history'
    `) as unknown as Array<{ id: string }>;
    if (!page) {
      throw new Error("History page missing");
    }
    const rows = (await sql`
      select version from page_versions where page_id = ${page.id} order by version
    `) as unknown as Array<{ version: number }>;
    expect(rows).toHaveLength(50);
    expect(rows[0]?.version).toBe(11);
    expect(rows.at(-1)?.version).toBe(60);
  });

  it("stops before discovery when a resumed run is cancelled", async () => {
    const owner = await createOwner();
    const source = await FixtureConfluenceSource.load(fixtureDirectory);
    const run = await db.transaction((tx) =>
      createImportRun(tx, {
        source: "confluence_cloud",
        dryRun: false,
        config: { baseUrl: "https://example.atlassian.net", spaceKeys: ["DOCS"] },
        startedBy: owner.id,
      }),
    );
    await db.transaction((tx) => updateImportRun(tx, { runId: run.id, status: "failed" }));

    const cancellingSource = Object.assign(Object.create(source) as typeof source, {
      async *pages(input: { spaceId: string }) {
        await db.transaction((tx) => cancelImportRun(tx, run.id));
        yield* source.pages(input);
      },
    });

    const result = await executeConfluenceImport(db, {
      source: cancellingSource,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["DOCS"],
      ownerId: owner.id,
      resumeRunId: run.id,
    });

    expect(result.cancelled).toBe(true);
    expect(result.pages).toBe(0);
    const [pages] = await sql`select count(*)::int as count from pages`;
    expect(pages?.count).toBe(0);
  });
});
