import { randomUUID } from "node:crypto";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL ?? "postgres://app:app@localhost:5432/app";

/** Creates (or reactivates) an invited test account; sign-in is invite-only. */
export async function inviteTestUser(
  email: string,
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
        'invited',
        ${options.isAdmin ?? false}
      )
      on conflict (email) do update set status = 'invited'
    `;
  } finally {
    await sql.end();
  }
}
