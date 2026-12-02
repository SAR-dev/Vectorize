import { rateLimits } from "@app/db";
import { sql } from "drizzle-orm";
import { AppError } from "./errors";
import type { Transaction } from "./transaction";

export type RateLimitInput = {
  key: string;
  limit: number;
  windowMs: number;
  now?: Date;
};

export type RateLimitResult = {
  count: number;
  remaining: number;
  windowStart: Date;
};

/**
 * Atomic fixed-window counter backed by Postgres. The row is created on first use and incremented
 * in place, so concurrent login attempts cannot bypass the limit.
 */
export async function consumeRateLimit(
  tx: Transaction,
  input: RateLimitInput,
): Promise<RateLimitResult> {
  const now = input.now ?? new Date();
  const windowStart = new Date(Math.floor(now.getTime() / input.windowMs) * input.windowMs);

  const [row] = await tx
    .insert(rateLimits)
    .values({ key: input.key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  const count = row?.count ?? 1;

  if (count > input.limit) {
    throw new AppError("RATE_LIMITED", "Too many requests", {
      details: { retryAt: new Date(windowStart.getTime() + input.windowMs).toISOString() },
    });
  }

  return { count, remaining: Math.max(0, input.limit - count), windowStart };
}
