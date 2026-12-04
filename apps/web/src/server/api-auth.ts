import { resolveApiToken } from "@app/core";
import { getDb } from "./db";

export async function getApiTokenUser(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) {
    return null;
  }
  return resolveApiToken(getDb(), header.slice(7).trim());
}
