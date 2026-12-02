import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDatabase>["db"];
export type Sql = ReturnType<typeof createDatabase>["sql"];

export type DatabaseOptions = {
  max?: number;
  idleTimeout?: number;
  connectTimeout?: number;
};

export function createDatabase(databaseUrl: string, options: DatabaseOptions = {}) {
  const sql = postgres(databaseUrl, {
    max: options.max ?? 10,
    idle_timeout: options.idleTimeout ?? 20,
    connect_timeout: options.connectTimeout ?? 10,
    onnotice: () => undefined,
  });

  return {
    db: drizzle(sql, { schema }),
    sql,
  };
}
