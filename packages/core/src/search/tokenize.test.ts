import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildSearchQuery, tokenizeForSearch } from "./tokenize";

describe("tokenizeForSearch", () => {
  it("emits overlapping bigrams for CJK runs", () => {
    expect(tokenizeForSearch("システム設計")).toBe("シス ステ テム ム設 設計");
    expect(tokenizeForSearch("設計書")).toBe("設計 計書");
    expect(tokenizeForSearch("設")).toBe("設");
  });

  it("normalizes half-width katakana and full-width Latin", () => {
    expect(tokenizeForSearch("ｼｽﾃﾑ")).toBe("シス ステ テム");
    expect(tokenizeForSearch("ＰＲＯＪ－１２３")).toBe("proj-123");
  });

  it("keeps identifiers and drops punctuation", () => {
    expect(tokenizeForSearch("PROJ-123 and issue_key")).toBe("proj-123 and issue_key");
    expect(tokenizeForSearch("hello, world!")).toBe("hello world");
  });

  it("does not stem English words", () => {
    expect(tokenizeForSearch("running")).toBe("running");
  });

  it("is idempotent and emits no accidental double spaces", () => {
    fc.assert(
      fc.property(fc.string(), (value) => {
        const once = tokenizeForSearch(value);
        expect(once).toBe(once.trim());
        expect(once).not.toContain("  ");
        expect(tokenizeForSearch(once)).toBe(once);
      }),
      { numRuns: 250 },
    );
  });
});

describe("buildSearchQuery", () => {
  it("joins CJK bigrams as a phrase", () => {
    expect(buildSearchQuery("システム設計")).toMatchObject({
      tsquery: "'シス'<->'ステ'<->'テム'<->'ム設'<->'設計'",
      oneCharacterCjk: false,
      highlightTerms: ["システム設計"],
    });
  });

  it("prefix-matches a trailing Latin word", () => {
    expect(buildSearchQuery("onboard")).toMatchObject({
      tsquery: "'onboard':*",
      oneCharacterCjk: false,
    });
    expect(buildSearchQuery("run")).toMatchObject({ tsquery: "'run':*" });
  });

  it("falls back to a title contains match for one CJK character", () => {
    expect(buildSearchQuery("設")).toMatchObject({
      tsquery: null,
      likeTerm: "設",
      oneCharacterCjk: true,
    });
  });

  it("ANDs separate words and CJK phrases", () => {
    expect(buildSearchQuery("設計 login")).toMatchObject({
      tsquery: "'設計' & 'login':*",
      highlightTerms: ["設計", "login"],
    });
  });
});
