import { z } from "zod";

const booleanFromEnv = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .default(false)
  .transform((value) => (typeof value === "boolean" ? value : value === "true"));

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().optional(),
);

const optionalEmail = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().email().optional(),
);

const commaList = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
  );

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  APP_URL: z.url("APP_URL must be a URL"),
  APP_SECRET: z.string().min(32, "APP_SECRET must be at least 32 characters"),
  INITIAL_ADMIN_EMAIL: optionalEmail,

  SMTP_URL: optionalString,
  MAIL_FROM: z.string().min(1, "MAIL_FROM is required"),
  MAIL_DEV_LOG: booleanFromEnv,
  ALLOWED_EMAIL_DOMAINS: commaList,

  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  LOGIN_TOKEN_TTL_MINUTES: z.coerce.number().int().min(1).max(120).default(15),

  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  STORAGE_LOCAL_PATH: z.string().default("/data/files"),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(1024).default(25),

  S3_ENDPOINT: optionalString,
  S3_BUCKET: optionalString,
  S3_REGION: optionalString,
  S3_ACCESS_KEY_ID: optionalString,
  S3_SECRET_ACCESS_KEY: optionalString,
  S3_FORCE_PATH_STYLE: booleanFromEnv,

  INSTANCE_TIMEZONE: z.string().default("UTC"),
  DEFAULT_LOCALE: z.enum(["en", "ja"]).default("en"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  /**
   * Runs the app against an in-process, seeded PGlite database instead of PostgreSQL.
   * Intended for local demos, screenshots, and the mock e2e suite. Never enable in production.
   */
  MOCK_MODE: booleanFromEnv,
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parse and validate configuration. Call this once at process startup, not at module import time,
 * so builds and tooling do not require a complete runtime environment.
 */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const env = envSchema.parse(source);

  if (env.MOCK_MODE && env.NODE_ENV === "production") {
    throw new Error("MOCK_MODE cannot be enabled in production");
  }

  if (env.STORAGE_DRIVER === "s3") {
    const missing = ["S3_BUCKET", "S3_REGION", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"].filter(
      (key) => !env[key as keyof Env],
    );

    if (missing.length > 0) {
      throw new Error(`S3 storage requires: ${missing.join(", ")}`);
    }
  }

  return env;
}

export function isProduction(env: Pick<Env, "NODE_ENV">): boolean {
  return env.NODE_ENV === "production";
}
