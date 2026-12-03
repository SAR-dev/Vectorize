import { describe, expect, it } from "vitest";
import { decryptImportSecret, encryptImportSecret } from "./import-secrets";

const secret = "x".repeat(32);

describe("import secrets", () => {
  it("round-trips with AES-256-GCM and a random IV", () => {
    const first = encryptImportSecret("email:api-token", secret);
    const second = encryptImportSecret("email:api-token", secret);

    expect(first).not.toEqual(second);
    expect(decryptImportSecret(first, secret)).toBe("email:api-token");
  });

  it("rejects a wrong key and tampering", () => {
    const payload = encryptImportSecret("email:api-token", secret);
    expect(() => decryptImportSecret(payload, "y".repeat(32))).toThrow();

    const tampered = new Uint8Array(payload);
    tampered[tampered.length - 1] = (tampered[tampered.length - 1] ?? 0) ^ 1;
    expect(() => decryptImportSecret(tampered, secret)).toThrow();
  });

  it("requires a 32-character app secret", () => {
    expect(() => encryptImportSecret("x", "short")).toThrow(/32/);
  });
});
