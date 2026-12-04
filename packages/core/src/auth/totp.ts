import { createHmac, randomBytes } from "node:crypto";
import { type Database, sessions, type User, users } from "@app/db";
import { and, eq } from "drizzle-orm";
import { AppError } from "../errors";
import { decryptImportSecret, encryptImportSecret } from "../import-secrets";
import { consumeRateLimit } from "../rate-limit";
import type { Transaction } from "../transaction";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_PERIOD_SECONDS = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW_STEPS = 1;
const SECRET_BYTES = 20;

function encodeBase32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }

  return output;
}

export function decodeBase32(input: string): Uint8Array {
  const normalized = input.toUpperCase().replaceAll(/[\s=-]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const character of normalized) {
    const index = BASE32_ALPHABET.indexOf(character);
    if (index < 0) {
      throw new Error("Invalid base32 secret");
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }

  return new Uint8Array(bytes);
}

export function generateTotpSecret(): string {
  return encodeBase32(randomBytes(SECRET_BYTES));
}

export function totpCode(secret: string, now: Date = new Date()): string {
  return totpCodeForStep(secret, Math.floor(now.getTime() / (TOTP_PERIOD_SECONDS * 1000)));
}

export function totpCodeForStep(secret: string, step: number): string {
  const key = decodeBase32(secret);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));

  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = (digest.at(-1) ?? 0) & 0x0f;
  const binary =
    ((digest[offset] ?? 0) & 0x7f) * 256 ** 3 +
    ((digest[offset + 1] ?? 0) & 0xff) * 256 ** 2 +
    ((digest[offset + 2] ?? 0) & 0xff) * 256 +
    ((digest[offset + 3] ?? 0) & 0xff);

  return String(binary % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, "0");
}

/** Returns the matched step, or null when the code is outside the ±1-step window. */
export function matchedTotpStep(
  secret: string,
  code: string,
  now: Date = new Date(),
  lastUsedStep: number | null = null,
): number | null {
  if (!/^\d{6}$/.test(code)) {
    return null;
  }

  const currentStep = Math.floor(now.getTime() / (TOTP_PERIOD_SECONDS * 1000));
  for (let delta = -TOTP_WINDOW_STEPS; delta <= TOTP_WINDOW_STEPS; delta += 1) {
    const step = currentStep + delta;
    if (step < 0 || (lastUsedStep !== null && step <= lastUsedStep)) {
      continue;
    }
    if (totpCodeForStep(secret, step) === code) {
      return step;
    }
  }

  return null;
}

export function totpUri(input: { secret: string; email: string; issuer?: string }): string {
  const issuer = input.issuer ?? "Vectorize";
  const label = encodeURIComponent(`${issuer}:${input.email}`);
  const params = new URLSearchParams({
    secret: input.secret,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function isTotpEnabled(user: Pick<User, "totpEnabledAt">): boolean {
  return user.totpEnabledAt !== null;
}

export async function beginTotpSetup(
  db: Database,
  input: { userId: string; email: string; appSecret: string },
): Promise<{ secret: string; uri: string }> {
  const [existing] = await db
    .select({ totpEnabledAt: users.totpEnabledAt })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1);
  if (existing?.totpEnabledAt) {
    throw new AppError("CONFLICT", "Disable two-factor authentication before setting it up again", {
      reason: "TOTP_ALREADY_ENABLED",
    });
  }

  const secret = generateTotpSecret();
  await db
    .update(users)
    .set({
      totpSecret: encryptImportSecret(secret, input.appSecret),
      totpEnabledAt: null,
      totpLastStep: null,
    })
    .where(eq(users.id, input.userId));

  return { secret, uri: totpUri({ secret, email: input.email }) };
}

export async function enableTotp(
  tx: Transaction,
  input: { userId: string; code: string; appSecret: string; now?: Date },
): Promise<void> {
  const [user] = await tx.select().from(users).where(eq(users.id, input.userId)).limit(1);
  if (!user?.totpSecret) {
    throw new AppError("BAD_REQUEST", "Start authenticator setup first", {
      reason: "TOTP_NOT_STARTED",
    });
  }

  const secret = decryptImportSecret(user.totpSecret, input.appSecret);
  const now = input.now ?? new Date();
  const step = matchedTotpStep(secret, input.code, now, user.totpLastStep);
  if (step === null) {
    throw new AppError("BAD_REQUEST", "That authenticator code is invalid", {
      reason: "INVALID_TOTP",
    });
  }

  await tx
    .update(users)
    .set({ totpEnabledAt: now, totpLastStep: step })
    .where(eq(users.id, user.id));
}

export async function disableTotp(
  tx: Transaction,
  input: { userId: string; code: string; appSecret: string; now?: Date },
): Promise<void> {
  const [user] = await tx.select().from(users).where(eq(users.id, input.userId)).limit(1);
  if (!user?.totpSecret || !user.totpEnabledAt) {
    throw new AppError("BAD_REQUEST", "Two-factor authentication is not enabled", {
      reason: "TOTP_NOT_ENABLED",
    });
  }

  const secret = decryptImportSecret(user.totpSecret, input.appSecret);
  const now = input.now ?? new Date();
  if (matchedTotpStep(secret, input.code, now, user.totpLastStep) === null) {
    throw new AppError("BAD_REQUEST", "That authenticator code is invalid", {
      reason: "INVALID_TOTP",
    });
  }

  await tx
    .update(users)
    .set({ totpSecret: null, totpEnabledAt: null, totpLastStep: null })
    .where(eq(users.id, user.id));
}

export async function verifyTotpLogin(
  tx: Transaction,
  input: { sessionId: string; code: string; appSecret: string; now?: Date },
): Promise<User> {
  const [row] = await tx
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, input.sessionId), eq(sessions.mfaPending, true)))
    .limit(1);

  if (!row?.user.totpSecret || !row.user.totpEnabledAt) {
    throw new AppError("NOT_FOUND", "Sign-in challenge not found");
  }

  const now = input.now ?? new Date();
  await consumeRateLimit(tx, {
    key: `totp-login:${row.user.id}`,
    limit: 10,
    windowMs: 10 * 60_000,
    now,
  });

  const secret = decryptImportSecret(row.user.totpSecret, input.appSecret);
  const step = matchedTotpStep(secret, input.code, now, row.user.totpLastStep);
  if (step === null) {
    throw new AppError("BAD_REQUEST", "That authenticator code is invalid", {
      reason: "INVALID_TOTP",
    });
  }

  const [updatedUser] = await tx
    .update(users)
    .set({ totpLastStep: step })
    .where(eq(users.id, row.user.id))
    .returning();
  await tx.update(sessions).set({ mfaPending: false }).where(eq(sessions.id, row.session.id));

  return updatedUser ?? row.user;
}
