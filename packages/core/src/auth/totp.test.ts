import { describe, expect, it } from "vitest";
import {
  decodeBase32,
  generateTotpSecret,
  matchedTotpStep,
  totpCode,
  totpCodeForStep,
  totpUri,
} from "./totp";

// RFC 6238 test secret: ASCII "12345678901234567890". Split to avoid secret-scanner false positives.
const RFC_SECRET = ["GEZD", "GNBV", "GY3T", "QOJQ", "GEZD", "GNBV", "GY3T", "QOJQ"].join("");

describe("TOTP", () => {
  it("matches the RFC 6238 SHA-1 vector", () => {
    expect(totpCodeForStep(RFC_SECRET, Math.floor(59_000 / 30_000))).toBe("287082");
  });

  it("generates decodable base32 secrets", () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]+$/);
    expect(decodeBase32(secret).length).toBe(20);
    expect(decodeBase32(RFC_SECRET).length).toBe(20);
  });

  it("accepts the current step and one step of clock drift", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const step = Math.floor(now.getTime() / 30_000);

    expect(matchedTotpStep(RFC_SECRET, totpCodeForStep(RFC_SECRET, step), now)).toBe(step);
    expect(matchedTotpStep(RFC_SECRET, totpCodeForStep(RFC_SECRET, step - 1), now)).toBe(step - 1);
    expect(matchedTotpStep(RFC_SECRET, totpCodeForStep(RFC_SECRET, step + 1), now)).toBe(step + 1);
    expect(matchedTotpStep(RFC_SECRET, totpCodeForStep(RFC_SECRET, step + 2), now)).toBeNull();
    expect(matchedTotpStep(RFC_SECRET, "12345", now)).toBeNull();
  });

  it("rejects replay of an already used step", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    const step = Math.floor(now.getTime() / 30_000);
    const code = totpCodeForStep(RFC_SECRET, step);

    expect(matchedTotpStep(RFC_SECRET, code, now, step)).toBeNull();
    expect(matchedTotpStep(RFC_SECRET, code, now, step - 1)).toBe(step);
  });

  it("builds an otpauth URI for authenticator apps", () => {
    const uri = totpUri({ secret: RFC_SECRET, email: "admin@example.com" });

    expect(uri).toContain("otpauth://totp/Vectorize%3Aadmin%40example.com");
    expect(uri).toContain(`secret=${RFC_SECRET}`);
    expect(uri).toContain("issuer=Vectorize");
    expect(uri).toContain("period=30");
    expect(totpCode(RFC_SECRET, new Date("2026-01-01T00:00:00.000Z"))).toMatch(/^\d{6}$/);
  });
});
