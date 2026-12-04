import { resolveSession, SESSION_COOKIE_NAME } from "@app/core";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { getAuthSettings, getEnv } from "./env";
import { getMockAuth, isMockMode } from "./mock-db";

export async function getSessionAuth() {
  if (isMockMode()) {
    return getMockAuth();
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return resolveSession(getDb(), token, getAuthSettings(getEnv()));
}
