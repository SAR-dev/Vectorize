import { consumeRateLimit, isAppError, resolveApiToken } from "@app/core";
import { NextResponse } from "next/server";
import { getDb } from "./db";

export type ApiUser = NonNullable<Awaited<ReturnType<typeof resolveApiToken>>>;

export type ApiAuthResult =
  | {
      user: ApiUser;
      headers: Record<string, string>;
    }
  | { response: NextResponse };

export async function authenticateApi(
  request: Request,
  options: { limit?: number; windowMs?: number; write?: boolean } = {},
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

  if (options.write && user.scope !== "read_write") {
    return {
      response: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "This token is read-only" } },
        { status: 403 },
      ),
    };
  }

  const limit = options.limit ?? 120;
  const windowMs = options.windowMs ?? 60_000;
  const db = getDb();

  try {
    const result = await db.transaction((tx) =>
      consumeRateLimit(tx, {
        key: `api:${limit}:${user.id}`,
        limit,
        windowMs,
      }),
    );
    return {
      user,
      headers: {
        "x-ratelimit-limit": String(limit),
        "x-ratelimit-remaining": String(result.remaining),
        "x-ratelimit-reset": String(Math.ceil((result.windowStart.getTime() + windowMs) / 1000)),
      },
    };
  } catch (error) {
    if (isAppError(error) && error.code === "RATE_LIMITED") {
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
              "retry-after": "60",
              "x-ratelimit-limit": String(limit),
              "x-ratelimit-remaining": "0",
            },
          },
        ),
      };
    }
    throw error;
  }
}
