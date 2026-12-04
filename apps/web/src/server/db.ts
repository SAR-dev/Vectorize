import { createDatabase, type Database, type Sql } from "@app/db";
import { getEnv } from "./env";
import { getMockDatabase, isMockMode } from "./mock-db";

type GlobalDatabase = {
  db?: Database;
  sql?: Sql;
};

const globalForDatabase = globalThis as unknown as { __vectorizeDb?: GlobalDatabase };

export function getDatabase(): { db: Database; sql: Sql } {
  if (isMockMode()) {
    return { db: getMockDatabase(), sql: undefined as unknown as Sql };
  }

  if (!globalForDatabase.__vectorizeDb) {
    globalForDatabase.__vectorizeDb = createDatabase(getEnv().DATABASE_URL);
  }

  return {
    db: globalForDatabase.__vectorizeDb.db as Database,
    sql: globalForDatabase.__vectorizeDb.sql as Sql,
  };
}

export function getDb(): Database {
  return getDatabase().db;
}
