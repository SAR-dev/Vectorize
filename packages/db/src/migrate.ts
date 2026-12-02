import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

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
    await migrate(drizzle(sql), { migrationsFolder });
  } finally {
    await sql.end();
  }
}
