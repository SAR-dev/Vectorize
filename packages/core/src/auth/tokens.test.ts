import { describe, expect, it } from "vitest";
import {
  generateLoginCode,
  generateLoginToken,
  hashLoginCode,
  hashToken,
  loginTokenExpiry,
  MAX_CODE_ATTEMPTS,
  sessionExpiry,
  verifyLoginCode,
} from "./tokens";

const secret = "0123456789abcdef0123456789abcdef";

describe("login tokens", () => {
  it("generates URL-safe tokens with 256 bits of entropy", () => {
    const token = generateLoginToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(hashToken(token)).toHaveLength(32);
  });

  it("generates six-digit codes", () => {
    for (let index = 0; index < 20; index += 1) {
      expect(generateLoginCode()).toMatch(/^\d{6}$/);
    }
  });

  it("verifies a code against a per-row HMAC", () => {
    const id = "0190a0b0-0000-7000-8000-000000000001";
    const code = "123456";
    const stored = hashLoginCode(id, code, secret);

    expect(verifyLoginCode(id, code, stored, secret)).toBe(true);
    expect(verifyLoginCode(id, "000000", stored, secret)).toBe(false);
    expect(verifyLoginCode("other-id", code, stored, secret)).toBe(false);
  });

  it("caps code attempts at five", () => {
    expect(MAX_CODE_ATTEMPTS).toBe(5);
  });

  it("calculates expiry in the future", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    expect(loginTokenExpiry(now, 15).toISOString()).toBe("2026-01-01T00:15:00.000Z");
    expect(sessionExpiry(now, 30).toISOString()).toBe("2026-01-31T00:00:00.000Z");
  });
});
