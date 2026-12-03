import { sql } from "drizzle-orm";
import type { Database } from "./client";

export type { Database, DatabaseOptions, Sql } from "./client";
export { createDatabase } from "./client";
export * from "./schema";

export async function pingDatabase(db: Database): Promise<void> {
  await db.execute(sql`select 1`);
}
