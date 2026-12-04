import { isIP } from "node:net";
import type { Env } from "@app/config";
import { type AuthSettings, resolveSession, SESSION_COOKIE_NAME } from "@app/core";
import type { Database, Session, User } from "@app/db";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE_NAME } from "@/i18n/config";
import { getDb } from "./db";
import { getAuthSettings, getEnv } from "./env";
import { getMockAuth, isMockMode } from "./mock-db";

export type AuthContext = {
  session: Session;
  user: User;
};

export type Context = {
  db: Database;
  env: Env;
  settings: AuthSettings;
  auth: AuthContext | null;
  pendingAuth: AuthContext | null;
  ip: string | null;
  userAgent: string | null;
  setSessionCookie: (token: string, expiresAt: Date) => void;
  clearSessionCookie: () => void;
  setLocaleCookie: (locale: "en" | "ja") => void;
};

function clientIp(forwardedFor: string | null, realIp: string | null): string | null {
  const candidate = forwardedFor?.split(",")[0]?.trim() ?? realIp?.trim() ?? null;
  if (!candidate || !isIP(candidate)) {
    return null;
  }

  return candidate;
}

export async function createContext(): Promise<Context> {
  const env = getEnv();
  const settings = getAuthSettings(env);
  const db = getDb();
  const cookieStore = await cookies();
  const requestHeaders = await headers();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const mockAuth = isMockMode() ? await getMockAuth() : null;
  const session = mockAuth
    ? mockAuth
    : sessionToken
      ? await resolveSession(db, sessionToken, settings)
      : null;
  const pendingSession =
    !session && sessionToken
      ? await resolveSession(db, sessionToken, settings, new Date(), { allowPending: true })
      : null;

  return {
    db,
    env,
    settings,
    auth: session,
    pendingAuth: session ? null : pendingSession,
    ip: clientIp(requestHeaders.get("x-forwarded-for"), requestHeaders.get("x-real-ip")),
    userAgent: requestHeaders.get("user-agent")?.slice(0, 512) ?? null,
    setSessionCookie(token, expiresAt) {
      cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        expires: expiresAt,
      });
    },
    clearSessionCookie() {
      cookieStore.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        expires: new Date(0),
      });
    },
    setLocaleCookie(locale) {
      cookieStore.set(LOCALE_COOKIE_NAME, locale, {
        httpOnly: false,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
    },
  };
}
