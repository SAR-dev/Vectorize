import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));
const MIGRATION_LOCK_NAME = "vectorize:migrations";

export async function runMigrations(databaseUrl: string): Promise<void> {
  const sql = postgres(databaseUrl, {
    max: 1,
    onnotice: () => undefined,
  });

  try {
    // Extensions are required by the schema and are safe to create repeatedly. Keeping them here
    // (rather than inside a generated migration) means a fresh database always migrates cleanly.
    await sql`create extension if not exists citext`;
    await sql`create extension if not exists pg_trgm`;

    // Only one process may migrate at a time. The lock is released when the connection closes,
    // even if the migration throws.
    await sql`select pg_advisory_lock(hashtextextended(${MIGRATION_LOCK_NAME}, 0))`;

    try {
      await migrate(drizzle(sql), { migrationsFolder });
    } finally {
      await sql`select pg_advisory_unlock(hashtextextended(${MIGRATION_LOCK_NAME}, 0))`;
    }
  } finally {
    await sql.end();
  }
}
