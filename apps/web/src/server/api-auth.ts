import { resolveApiToken } from "@app/core";
import { NextResponse } from "next/server";
import { getDb } from "./db";

type RateState = { count: number; resetAt: number };

const globalForApi = globalThis as unknown as {
  __vectorizeApiRate?: Map<string, RateState>;
};

function rateStore(): Map<string, RateState> {
  if (!globalForApi.__vectorizeApiRate) {
    globalForApi.__vectorizeApiRate = new Map();
  }
  return globalForApi.__vectorizeApiRate;
}

export type ApiUser = NonNullable<Awaited<ReturnType<typeof resolveApiToken>>>;

export type ApiAuthResult =
  | {
      user: ApiUser;
      headers: Record<string, string>;
    }
  | { response: NextResponse };

export async function authenticateApi(
  request: Request,
  options: { limit?: number; windowMs?: number } = {},
): Promise<ApiAuthResult> {
  const header = request.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("bearer ")) {
    return {
      response: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Bearer token required" } },
        { status: 401, headers: { "www-authenticate": "Bearer" } },
      ),
    };
  }

  const user = await resolveApiToken(getDb(), header.slice(7).trim());
  if (!user) {
    return {
      response: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Invalid or revoked token" } },
        { status: 401, headers: { "www-authenticate": "Bearer" } },
      ),
    };
  }

  const limit = options.limit ?? 120;
  const windowMs = options.windowMs ?? 60_000;
  const now = Date.now();
  const store = rateStore();
  const key = `${user.id}:${limit}`;
  const state = store.get(key);

  if (!state || state.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
  } else if (state.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((state.resetAt - now) / 1000));
    return {
      response: NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many API requests. Retry later.",
          },
        },
        {
          status: 429,
          headers: {
            "retry-after": String(retryAfter),
            "x-ratelimit-limit": String(limit),
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": String(Math.ceil(state.resetAt / 1000)),
          },
        },
      ),
    };
  } else {
    state.count += 1;
  }

  const current = store.get(key) ?? { count: 1, resetAt: now + windowMs };
  return {
    user,
    headers: {
      "x-ratelimit-limit": String(limit),
      "x-ratelimit-remaining": String(Math.max(0, limit - current.count)),
      "x-ratelimit-reset": String(Math.ceil(current.resetAt / 1000)),
    },
  };
}
