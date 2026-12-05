import { describe, expect, it } from "vitest";
import { parseQuery, QueryParseError } from "./parser";

describe("parseQuery", () => {
  it("parses fields, quotes, lists, negation, and free text", () => {
    const query = parseQuery(
      'status:"In Progress" assignee:me type:bug,story priority>=high -label:wontfix due<today is:open "login error"',
    );

    expect(query.terms).toEqual([
      { kind: "field", field: "status", operator: ":", values: ["In Progress"], negated: false },
      { kind: "field", field: "assignee", operator: ":", values: ["me"], negated: false },
      { kind: "field", field: "type", operator: ":", values: ["bug", "story"], negated: false },
      { kind: "field", field: "priority", operator: ">=", values: ["high"], negated: false },
      { kind: "field", field: "label", operator: ":", values: ["wontfix"], negated: true },
      { kind: "field", field: "due", operator: "<", values: ["today"], negated: false },
      { kind: "field", field: "is", operator: ":", values: ["open"], negated: false },
      { kind: "text", value: "login error", negated: false },
    ]);
  });

  it("parses parenthesised lists and escaped quotes", () => {
    const query = parseQuery('label:(frontend, "needs design") "say \\"hi\\""');

    expect(query.terms[0]).toEqual({
      kind: "field",
      field: "label",
      operator: ":",
      values: ["frontend", "needs design"],
      negated: false,
    });
    expect(query.terms[1]).toEqual({
      kind: "text",
      value: 'say "hi"',
      negated: false,
    });
  });

  it("parses ORDER BY", () => {
    const query = parseQuery("is:open ORDER BY priority ASC");
    expect(query.orderBy).toEqual({ field: "priority", direction: "asc" });
    expect(query.terms).toEqual([
      { kind: "field", field: "is", operator: ":", values: ["open"], negated: false },
    ]);
  });

  it("parses custom-field filters", () => {
    expect(parseQuery("field:team=platform field:severity=high").terms).toEqual([
      {
        kind: "field",
        field: "field",
        operator: ":",
        values: ["team=platform"],
        negated: false,
      },
      {
        kind: "field",
        field: "field",
        operator: ":",
        values: ["severity=high"],
        negated: false,
      },
    ]);
  });

  it("treats Japanese free text as text", () => {
    expect(parseQuery("請求書 エクスポート").terms).toEqual([
      { kind: "text", value: "請求書", negated: false },
      { kind: "text", value: "エクスポート", negated: false },
    ]);
  });

  it("rejects invalid filters with a typed error", () => {
    expect(() => parseQuery("unknown:value")).toThrow(QueryParseError);
    expect(() => parseQuery("status>done")).toThrow(QueryParseError);
    expect(() => parseQuery("label:")).toThrow(QueryParseError);
    expect(() => parseQuery('status:"open')).toThrow(QueryParseError);
    expect(() => parseQuery("-")).toThrow(QueryParseError);
  });

  it("never returns SQL or throws untyped errors for fuzzed input", () => {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789:"()-_<>=! 請求書';
    let seed = 42;

    for (let run = 0; run < 1000; run += 1) {
      seed = (seed * 1103515245 + 12345) % 2147483647;
      const length = seed % 40;
      let input = "";

      for (let index = 0; index < length; index += 1) {
        seed = (seed * 1103515245 + 12345) % 2147483647;
        input += alphabet[seed % alphabet.length] ?? "";
      }

      try {
        parseQuery(input);
      } catch (error) {
        expect(error).toBeInstanceOf(QueryParseError);
      }
    }
  });
});
