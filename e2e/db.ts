import { randomUUID } from "node:crypto";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL ?? "postgres://app:app@localhost:5432/app";

async function upsertTestUser(
  email: string,
  status: "invited" | "active",
  options: { isAdmin?: boolean } = {},
): Promise<void> {
  const sql = postgres(databaseUrl, { max: 1, onnotice: () => undefined });
  try {
    await sql`
      insert into users (id, email, name, status, is_admin)
      values (
        ${randomUUID()},
        ${email},
        ${email.split("@")[0] ?? "Test"},
        ${status},
        ${options.isAdmin ?? false}
      )
      on conflict (email) do update set status = ${status}
    `;
  } finally {
    await sql.end();
  }
}

/** Creates (or reactivates) an invited test account; sign-in is invite-only. */
export async function inviteTestUser(
  email: string,
  options: { isAdmin?: boolean } = {},
): Promise<void> {
  await upsertTestUser(email, "invited", options);
}

export async function createTestUser(
  email: string,
  options: { isAdmin?: boolean; status?: "invited" | "active" } = {},
): Promise<void> {
  await upsertTestUser(email, options.status ?? "active", options);
}

/** Keeps the per-IP login/verify counters from accumulating across the suite. */
export async function clearRateLimits(): Promise<void> {
  const sql = postgres(databaseUrl, { max: 1, onnotice: () => undefined });
  try {
    await sql`delete from rate_limits`;
  } finally {
    await sql.end();
  }
}
