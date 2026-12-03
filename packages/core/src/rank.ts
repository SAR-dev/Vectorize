import { issues } from "@app/db";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { AppError } from "./errors";
import type { Transaction } from "./transaction";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE = BigInt(ALPHABET.length);
const WIDTH = 12;
const MAX = BASE ** BigInt(WIDTH);
const RANK_PATTERN = /^[0-9A-Za-z]{12}$/;

export function isValidRank(rank: string): boolean {
  return RANK_PATTERN.test(rank);
}

export function rankToValue(rank: string): bigint {
  if (!isValidRank(rank)) {
    throw new AppError("BAD_REQUEST", "Invalid issue rank", { reason: "RANK_INVALID" });
  }

  let value = 0n;
  for (const character of rank) {
    value = value * BASE + BigInt(ALPHABET.indexOf(character));
  }

  return value;
}

export function valueToRank(value: bigint): string {
  if (value < 0n || value >= MAX) {
    throw new AppError("BAD_REQUEST", "Issue rank is out of range", {
      reason: "RANK_OUT_OF_RANGE",
    });
  }

  let current = value;
  let result = "";

  while (current > 0n) {
    result = `${ALPHABET[Number(current % BASE)]}${result}`;
    current /= BASE;
  }

  return result.padStart(WIDTH, "0");
}

/**
 * Fixed-width base62 ranks keep lexicographic order equal to numeric order. The width leaves
 * enormous space between neighbours; a rebalance is only needed after many insertions in one gap.
 */
export function generateKeyBetween(prev: string | null, next: string | null): string {
  const low = prev ? rankToValue(prev) : 0n;
  const high = next ? rankToValue(next) : MAX;

  if (low >= high) {
    throw new AppError("BAD_REQUEST", "Rank neighbours are out of order", {
      reason: "RANK_ORDER",
    });
  }

  if (!next) {
    // Appending uses a fixed step instead of the midpoint: midpoint-to-MAX halves the remaining
    // space on every append and exhausts after ~40 siblings. The step leaves room for inserts
    // between neighbours while allowing billions of appends.
    const appendStep = BASE ** 6n;
    const appended = low + appendStep;
    return valueToRank(appended < MAX ? appended : (low + MAX) / 2n);
  }

  if (high - low <= 1n) {
    throw new AppError("CONFLICT", "No rank space left between these issues", {
      reason: "RANK_EXHAUSTED",
    });
  }

  return valueToRank((low + high) / 2n);
}

export function generateNKeysBetween(
  prev: string | null,
  next: string | null,
  count: number,
): string[] {
  if (count <= 0) {
    return [];
  }

  const low = prev ? rankToValue(prev) : 0n;
  const high = next ? rankToValue(next) : MAX;

  if (high - low <= BigInt(count)) {
    throw new AppError("CONFLICT", "No rank space left", { reason: "RANK_EXHAUSTED" });
  }

  const step = (high - low) / BigInt(count + 1);
  return Array.from({ length: count }, (_, index) => valueToRank(low + step * BigInt(index + 1)));
}

export async function nextRankForProject(tx: Transaction, projectId: string): Promise<string> {
  let [last] = await tx
    .select({ rank: issues.rank })
    .from(issues)
    .where(and(eq(issues.projectId, projectId), isNull(issues.deletedAt)))
    .orderBy(desc(issues.rank))
    .limit(1);

  if (last?.rank && !isValidRank(last.rank)) {
    await rebalanceRanks(tx, projectId);
    [last] = await tx
      .select({ rank: issues.rank })
      .from(issues)
      .where(and(eq(issues.projectId, projectId), isNull(issues.deletedAt)))
      .orderBy(desc(issues.rank))
      .limit(1);
  }

  return generateKeyBetween(last?.rank ?? null, null);
}

export async function rebalanceRanks(tx: Transaction, projectId: string): Promise<number> {
  const rows = await tx
    .select({ id: issues.id })
    .from(issues)
    .where(and(eq(issues.projectId, projectId), isNull(issues.deletedAt)))
    .orderBy(asc(issues.rank));

  if (rows.length === 0) {
    return 0;
  }

  const step = MAX / BigInt(rows.length + 1);

  for (const [index, row] of rows.entries()) {
    await tx
      .update(issues)
      .set({ rank: valueToRank(step * BigInt(index + 1)) })
      .where(eq(issues.id, row.id));
  }

  return rows.length;
}
