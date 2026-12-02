import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const LOGIN_TOKEN_BYTES = 32;
export const SESSION_TOKEN_BYTES = 32;
export const LOGIN_CODE_DIGITS = 6;
export const MAX_CODE_ATTEMPTS = 5;

export function generateLoginToken(): string {
  return randomBytes(LOGIN_TOKEN_BYTES).toString("base64url");
}

export function generateSessionToken(): string {
  return randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
}

export function hashToken(token: string): Uint8Array {
  return createHash("sha256").update(token, "utf8").digest();
}

export function generateLoginCode(): string {
  return randomInt(0, 10 ** LOGIN_CODE_DIGITS)
    .toString()
    .padStart(LOGIN_CODE_DIGITS, "0");
}

export function hashLoginCode(id: string, code: string, appSecret: string): Uint8Array {
  return createHmac("sha256", appSecret).update(`${id}\0${code}`, "utf8").digest();
}

export function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
}

export function verifyLoginCode(
  id: string,
  code: string,
  storedHash: Uint8Array,
  appSecret: string,
): boolean {
  return constantTimeEqual(hashLoginCode(id, code, appSecret), storedHash);
}

export function loginTokenExpiry(now: Date, ttlMinutes: number): Date {
  return new Date(now.getTime() + ttlMinutes * 60_000);
}

export function sessionExpiry(now: Date, ttlDays: number): Date {
  return new Date(now.getTime() + ttlDays * 86_400_000);
}
