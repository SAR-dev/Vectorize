import { resolveSession, SESSION_COOKIE_NAME } from "@app/core";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { getAuthSettings, getEnv } from "./env";

export async function getSessionAuth() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  return resolveSession(getDb(), token, getAuthSettings(getEnv()));
}
