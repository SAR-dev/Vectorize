import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

const base = {
  DATABASE_URL: "postgres://app:app@localhost:5432/app",
  APP_URL: "http://localhost:3000",
  APP_SECRET: "0123456789abcdef0123456789abcdef",
  MAIL_FROM: "Vectorize <noreply@example.com>",
};

describe("parseEnv", () => {
  it("applies development defaults", () => {
    const env = parseEnv(base);

    expect(env.NODE_ENV).toBe("development");
    expect(env.SESSION_TTL_DAYS).toBe(30);
    expect(env.LOGIN_TOKEN_TTL_MINUTES).toBe(15);
    expect(env.DEFAULT_LOCALE).toBe("en");
    expect(env.MAIL_DEV_LOG).toBe(false);
    expect(env.ALLOWED_EMAIL_DOMAINS).toEqual([]);
  });

  it("parses comma-separated domains and booleans", () => {
    const env = parseEnv({
      ...base,
      ALLOWED_EMAIL_DOMAINS: "Example.com, team.example",
      MAIL_DEV_LOG: "true",
      DEFAULT_LOCALE: "ja",
    });

    expect(env.ALLOWED_EMAIL_DOMAINS).toEqual(["example.com", "team.example"]);
    expect(env.MAIL_DEV_LOG).toBe(true);
    expect(env.DEFAULT_LOCALE).toBe("ja");
  });

  it("rejects a short app secret", () => {
    expect(() => parseEnv({ ...base, APP_SECRET: "too-short" })).toThrow(/APP_SECRET/);
  });

  it("requires S3 credentials when the s3 driver is selected", () => {
    expect(() => parseEnv({ ...base, STORAGE_DRIVER: "s3" })).toThrow(/S3_BUCKET/);
  });
});
