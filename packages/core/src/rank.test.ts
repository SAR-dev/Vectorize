import { describe, expect, it } from "vitest";
import {
  generateKeyBetween,
  generateNKeysBetween,
  isValidRank,
  rankToValue,
  valueToRank,
} from "./rank";

describe("rank service", () => {
  it("round-trips fixed-width base62 values", () => {
    for (const value of [0n, 1n, 61n, 62n, 123456789n]) {
      const rank = valueToRank(value);
      expect(rank).toHaveLength(12);
      expect(isValidRank(rank)).toBe(true);
      expect(rankToValue(rank)).toBe(value);
    }
  });

  it("generates a key strictly between neighbours", () => {
    const first = generateKeyBetween(null, null);
    const second = generateKeyBetween(first, null);
    const between = generateKeyBetween(first, second);

    expect(rankToValue(first)).toBeLessThan(rankToValue(between));
    expect(rankToValue(between)).toBeLessThan(rankToValue(second));
  });

  it("generates a sorted batch", () => {
    const keys = generateNKeysBetween(null, null, 10);
    expect(keys).toHaveLength(10);

    for (let index = 1; index < keys.length; index += 1) {
      expect(rankToValue(keys[index - 1] ?? "")).toBeLessThan(rankToValue(keys[index] ?? ""));
    }
  });

  it("rejects invalid neighbours and exhausted gaps", () => {
    expect(() => generateKeyBetween("not-a-rank", null)).toThrow(/rank/i);
    const adjacent = valueToRank(1n);
    expect(() => generateKeyBetween(valueToRank(0n), adjacent)).toThrow(/rank space/i);
  });
});

describe("rank appends", () => {
  it("supports long append sequences without exhausting", () => {
    let previous: string | null = null;
    for (let index = 0; index < 500; index += 1) {
      const next = generateKeyBetween(previous, null);
      if (previous) {
        expect(rankToValue(next)).toBeGreaterThan(rankToValue(previous));
      }
      previous = next;
    }
  });
});
