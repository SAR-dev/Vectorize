import { type Database, users } from "@app/db";
import { eq } from "drizzle-orm";
import { isEmailDomainAllowed, nameFromEmail, normalizeEmail } from "./auth/service";
import { AppError } from "./errors";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

export async function inviteUser(
  tx: Transaction,
  input: {
    email: string;
    name?: string | null;
    isAdmin?: boolean;
    allowedEmailDomains: readonly string[];
  },
) {
  const email = normalizeEmail(input.email);
  if (!email.includes("@")) {
    throw new AppError("BAD_REQUEST", "Enter a valid email address", {
      reason: "INVALID_EMAIL",
    });
  }
  if (
    input.allowedEmailDomains.length > 0 &&
    !isEmailDomainAllowed(email, input.allowedEmailDomains)
  ) {
    throw new AppError("BAD_REQUEST", "That email domain is not allowed", {
      reason: "INVITE_DOMAIN",
    });
  }

  const [existing] = await tx
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);
  if (existing) {
    throw new AppError("CONFLICT", "A user with that email already exists", {
      reason: "EMAIL_TAKEN",
    });
  }

  const [created] = await tx
    .insert(users)
    .values({
      id: newId(),
      email,
      name: input.name?.trim() || nameFromEmail(email),
      isAdmin: input.isAdmin ?? false,
      status: "invited",
    })
    .returning();

  if (!created) {
    throw new AppError("INTERNAL", "Could not create the invitation");
  }

  return created;
}

export async function revokeInvitation(tx: Transaction, input: { userId: string }): Promise<void> {
  const [user] = await tx.select().from(users).where(eq(users.id, input.userId)).limit(1);
  if (!user || user.isPlaceholder || user.status !== "invited") {
    throw new AppError("NOT_FOUND", "Invitation not found");
  }

  await tx.delete(users).where(eq(users.id, user.id));
}

export async function listInvitations(db: Database) {
  return db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      isAdmin: users.isAdmin,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.status, "invited"))
    .orderBy(users.createdAt);
}
