import { createHash, randomBytes } from "node:crypto";
import { apiTokens, type Database, users } from "@app/db";
import { and, desc, eq, isNull } from "drizzle-orm";
import { writeAuditEvent } from "./audit";
import { AppError } from "./errors";
import { newId } from "./ids";
import type { Transaction } from "./transaction";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type ApiTokenScope = "read" | "read_write";

export async function createApiToken(
  tx: Transaction,
  input: { userId: string; name: string; scope?: ApiTokenScope },
): Promise<{ token: string; id: string; name: string; scope: ApiTokenScope; createdAt: Date }> {
  const name = input.name.trim();
  if (!name) {
    throw new AppError("BAD_REQUEST", "Token name is required", { reason: "NAME_REQUIRED" });
  }
  if (name.length > 80) {
    throw new AppError("BAD_REQUEST", "Token name is too long", { reason: "NAME_TOO_LONG" });
  }

  const scope = input.scope ?? "read_write";
  if (scope !== "read" && scope !== "read_write") {
    throw new AppError("BAD_REQUEST", "Unsupported token scope");
  }
  const token = `vz_${randomBytes(32).toString("base64url")}`;
  const [row] = await tx
    .insert(apiTokens)
    .values({
      id: newId(),
      userId: input.userId,
      name,
      tokenHash: hashToken(token),
      scope,
    })
    .returning();

  if (!row) {
    throw new AppError("INTERNAL", "Could not create the API token");
  }

  await writeAuditEvent(tx, {
    actorId: input.userId,
    action: "api_token.created",
    resourceType: "api_token",
    resourceId: row.id,
    metadata: { name: row.name },
  });
  return { token, id: row.id, name: row.name, scope, createdAt: row.createdAt };
}

export async function listApiTokens(db: Database, userId: string) {
  return db
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      scope: apiTokens.scope,
      lastUsedAt: apiTokens.lastUsedAt,
      revokedAt: apiTokens.revokedAt,
      createdAt: apiTokens.createdAt,
    })
    .from(apiTokens)
    .where(eq(apiTokens.userId, userId))
    .orderBy(desc(apiTokens.createdAt));
}

export async function revokeApiToken(tx: Transaction, input: { userId: string; tokenId: string }) {
  const [updated] = await tx
    .update(apiTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(apiTokens.id, input.tokenId), eq(apiTokens.userId, input.userId)))
    .returning({ id: apiTokens.id });

  if (!updated) {
    throw new AppError("NOT_FOUND", "Token not found");
  }
  await writeAuditEvent(tx, {
    actorId: input.userId,
    action: "api_token.revoked",
    resourceType: "api_token",
    resourceId: input.tokenId,
  });
  return { ok: true as const };
}

export async function resolveApiToken(
  db: Database,
  token: string,
): Promise<{
  id: string;
  email: string;
  name: string | null;
  isAdmin: boolean;
  scope: ApiTokenScope;
} | null> {
  if (!token.startsWith("vz_")) {
    return null;
  }

  const [row] = await db
    .select({
      tokenId: apiTokens.id,
      userId: users.id,
      email: users.email,
      name: users.name,
      isAdmin: users.isAdmin,
      scope: apiTokens.scope,
      status: users.status,
      placeholder: users.isPlaceholder,
    })
    .from(apiTokens)
    .innerJoin(users, eq(apiTokens.userId, users.id))
    .where(and(eq(apiTokens.tokenHash, hashToken(token)), isNull(apiTokens.revokedAt)))
    .limit(1);

  if (!row) {
    return null;
  }

  if (row.status !== "active" || row.placeholder) {
    return null;
  }

  await db.update(apiTokens).set({ lastUsedAt: new Date() }).where(eq(apiTokens.id, row.tokenId));

  return {
    id: row.userId,
    email: row.email,
    name: row.name,
    isAdmin: row.isAdmin,
    scope: row.scope as ApiTokenScope,
  };
}
