import { createDatabase, type Database, users } from "@app/db";
import { runMigrations } from "@app/db/migrate";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createImportRun,
  deleteImportSecret,
  getImportRun,
  listImportItems,
  listImportRuns,
  newId,
  readImportSecret,
  recordImportItem,
  saveImportSecret,
  updateImportRun,
} from "./index";

let container: StartedPostgreSqlContainer;
let db: Database;
let sql: ReturnType<typeof createDatabase>["sql"];

const appSecret = "0123456789abcdef0123456789abcdef";

async function createUser() {
  const [user] = await db
    .insert(users)
    .values({ id: newId(), email: "importer@example.com", name: "Importer", status: "active" })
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
  await sql`truncate table import_items, import_secrets, import_runs, users cascade`;
});

describe("import runs", () => {
  it("tracks run state, idempotent items, and encrypted credentials", async () => {
    const user = await createUser();
    const run = await db.transaction((tx) =>
      createImportRun(tx, {
        source: "confluence_cloud",
        dryRun: true,
        config: { spaceId: "source-1" },
        startedBy: user.id,
      }),
    );

    expect((await getImportRun(db, run.id))?.status).toBe("queued");
    await db.transaction((tx) =>
      updateImportRun(tx, { runId: run.id, status: "running", startedAt: new Date() }),
    );

    await db.transaction((tx) =>
      recordImportItem(tx, {
        runId: run.id,
        kind: "page",
        externalId: "page-1",
        outcome: "warning",
        message: "macro placeholder",
      }),
    );
    await db.transaction((tx) =>
      recordImportItem(tx, {
        runId: run.id,
        kind: "page",
        externalId: "page-1",
        internalId: newId(),
        outcome: "created",
      }),
    );

    const items = await listImportItems(db, { runId: run.id });
    expect(items).toHaveLength(1);
    expect(items[0]?.outcome).toBe("created");

    await db.transaction((tx) =>
      saveImportSecret(tx, {
        runId: run.id,
        plaintext: JSON.stringify({ email: "admin@example.com", token: "secret" }),
        appSecret,
      }),
    );
    expect(JSON.parse((await readImportSecret(db, { runId: run.id, appSecret })) ?? "{}")).toEqual({
      email: "admin@example.com",
      token: "secret",
    });

    await db.transaction((tx) => deleteImportSecret(tx, run.id));
    expect(await readImportSecret(db, { runId: run.id, appSecret })).toBeNull();

    const runs = await listImportRuns(db);
    expect(runs[0]?.id).toBe(run.id);
  });
});
