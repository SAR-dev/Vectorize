import { randomUUID } from "node:crypto";
import postgres from "postgres";

/**
 * Playwright runs against a long-lived development database. Clear only the short-lived auth
 * counters so repeated local runs are not blocked by the previous run's rate limits, and ensure
 * the instance admin exists because sign-in is invite-only.
 */
export default async function globalSetup(): Promise<void> {
  if (process.env.MOCK_MODE === "1" || process.env.MOCK_MODE === "true") {
    return;
  }

  const url = process.env.DATABASE_URL ?? "postgres://app:app@localhost:5432/app";
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL ?? "admin@example.com";
  const sql = postgres(url, { max: 1, onnotice: () => undefined });

  try {
    await sql`delete from rate_limits`;
    await sql`delete from login_tokens where consumed_at is null`;
    await sql`
      insert into users (id, email, name, status, is_admin)
      values (${randomUUID()}, ${adminEmail}, 'Admin', 'active', true)
      on conflict (email) do update set status = 'active', is_admin = true
    `;
  } finally {
    await sql.end();
  }
}
