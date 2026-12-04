import { fileURLToPath } from "node:url";
import { createDatabase, type Database } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { executeConfluenceDryRun } from "./confluence-dry-run";
import { FixtureConfluenceSource } from "./fixture-source";

const fixtureDirectory = fileURLToPath(new URL("../fixtures/confluence", import.meta.url));

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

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
  await sql`truncate table import_items, import_secrets, import_runs, projects, spaces, pages cascade`;
});

describe("Confluence dry-run harness", () => {
  it("imports a fixture twice (dry-run): deterministic report, zero domain writes, no import items, no secrets", async () => {
    const source = await FixtureConfluenceSource.load(fixtureDirectory);

    const first = await executeConfluenceDryRun(db, {
      source,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["DOCS"],
      appSecret: "x".repeat(32),
    });
    const second = await executeConfluenceDryRun(db, {
      source,
      baseUrl: "https://example.atlassian.net",
      spaceKeys: ["DOCS"],
      appSecret: "x".repeat(32),
    });

    expect(second.report).toEqual(first.report);
    expect(first.report.totalPages).toBe(4);
    expect(first.report.spaces[0]?.key).toBe("DOCS");
    expect(first.report.warnings).toEqual([
      "1 archived/trashed page(s) in DOCS will be imported as soft-deleted",
    ]);

    const [runs] = await sql`select count(*)::int as count from import_runs`;
    const [items] = await sql`select count(*)::int as count from import_items`;
    const [secrets] = await sql`select count(*)::int as count from import_secrets`;
    const [projects] = await sql`select count(*)::int as count from projects`;
    const [spaces] = await sql`select count(*)::int as count from spaces`;
    const [pages] = await sql`select count(*)::int as count from pages`;

    // Two dry-run runs recorded, but no domain/import-item side effects and no secrets retained.
    expect(runs?.count).toBe(2);
    expect(items?.count).toBe(0);
    expect(secrets?.count).toBe(0);
    expect(projects?.count).toBe(0);
    expect(spaces?.count).toBe(0);
    expect(pages?.count).toBe(0);
  });
});
