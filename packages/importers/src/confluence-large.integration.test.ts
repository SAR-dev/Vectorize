import { newId } from "@app/core";
import { createDatabase, type Database, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { executeConfluenceImport } from "./confluence-import";
import { FixtureConfluenceSource } from "./fixture-source";

const enabled = process.env.RUN_IMPORT_BENCHMARK === "1";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

beforeAll(async () => {
  if (!enabled) return;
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
  if (!enabled) return;
  await sql?.end();
  await container?.stop();
});

describe("Confluence 1,000-page benchmark", () => {
  it.runIf(enabled)(
    "imports 1,000 pages within budget",
    async () => {
      const [owner] = await db
        .insert(users)
        .values({ id: newId(), email: "load@example.com", name: "Load", status: "active" })
        .returning();
      if (!owner) throw new Error("owner missing");

      const pages = Array.from({ length: 1_000 }, (_, index) => {
        const group = Math.floor(index / 10);
        return {
          id: `page-${index}`,
          title: `Load page ${index} 日本語`,
          spaceId: "space-load",
          status: "current",
          parentId: index % 10 === 0 ? null : `page-${group * 10}`,
          body: {
            storage: {
              value: `<h1>Load page ${index}</h1><p>設計と実装のメモ ${index}。</p>`,
            },
          },
          version: { number: 1, createdAt: "2026-01-01T00:00:00.000Z" },
        };
      });

      const source = new FixtureConfluenceSource({
        spaces: [
          {
            id: "space-load",
            key: "LOAD",
            name: "Load test",
            status: "current",
            homepageId: "page-0",
          },
        ],
        pages,
        comments: [],
        versions: [],
        attachments: [],
      });

      const started = performance.now();
      const result = await executeConfluenceImport(db, {
        source,
        baseUrl: "https://example.atlassian.net",
        spaceKeys: ["LOAD"],
        ownerId: owner.id,
      });
      const elapsed = performance.now() - started;

      console.log(`1,000-page import: ${Math.round(elapsed)}ms`);
      console.log(result.warnings.slice(0, 8));
      expect(result.pages).toBe(1_000);
      expect(result.failed).toBe(0);
      expect(elapsed).toBeLessThan(60_000);
    },
    120_000,
  );
});
