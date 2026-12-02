import { type Env, parseEnv } from "@app/config";
import type { AuthSettings } from "@app/core";

let cached: Env | null = null;

export function getEnv(): Env {
  if (!cached) {
    cached = parseEnv();
  }

  return cached;
}

export function getAuthSettings(env: Env = getEnv()): AuthSettings {
  return {
    appUrl: env.APP_URL,
    appSecret: env.APP_SECRET,
    initialAdminEmail: env.INITIAL_ADMIN_EMAIL ?? null,
    allowedEmailDomains: env.ALLOWED_EMAIL_DOMAINS,
    loginTokenTtlMinutes: env.LOGIN_TOKEN_TTL_MINUTES,
    sessionTtlDays: env.SESSION_TTL_DAYS,
  };
}
