import { describe, expect, it } from "vitest";
import {
  emailDomain,
  invalidLoginError,
  isEmailDomainAllowed,
  nameFromEmail,
  normalizeEmail,
} from "./service";

describe("email helpers", () => {
  it("normalizes case and surrounding whitespace", () => {
    expect(normalizeEmail("  Person@Example.COM ")).toBe("person@example.com");
  });

  it("extracts the domain", () => {
    expect(emailDomain("person@Example.com")).toBe("example.com");
    expect(emailDomain("not-an-email")).toBeNull();
  });

  it("matches allowed domains case-insensitively", () => {
    expect(isEmailDomainAllowed("person@example.com", ["Example.com"])).toBe(true);
    expect(isEmailDomainAllowed("person@example.com", ["other.example"])).toBe(false);
    expect(isEmailDomainAllowed("person@sub.example.com", ["example.com"])).toBe(false);
  });

  it("builds a readable name from the local part", () => {
    expect(nameFromEmail("taro.yamada@example.com")).toBe("Taro Yamada");
    expect(nameFromEmail("single@example.com")).toBe("Single");
  });
});

describe("invalidLoginError", () => {
  it("is generic and stable", () => {
    const error = invalidLoginError();
    expect(error.code).toBe("BAD_REQUEST");
    expect(error.reason).toBe("INVALID_LOGIN");
    expect(error.message).not.toMatch(/email|user|account/i);
  });
});
