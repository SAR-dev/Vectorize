import { describe, expect, it } from "vitest";
import {
  docFromText,
  EditorValidationError,
  extractReferences,
  fromMarkdown,
  toMarkdown,
  toPlainText,
  validateDoc,
} from "./index";

describe("editor conversions", () => {
  it("converts plain text and Japanese paragraphs", () => {
    const doc = docFromText("First paragraph\n\n請求書のエクスポート");
    expect(toPlainText(doc)).toBe("First paragraph\n\n請求書のエクスポート");
  });

  it("validates known documents and rejects unknown nodes", () => {
    expect(() => validateDoc(docFromText("ok"))).not.toThrow();
    expect(() => validateDoc({ type: "doc", content: [{ type: "nope" }] })).toThrow(
      EditorValidationError,
    );
  });

  it("round-trips headings, lists, and code through Markdown", () => {
    const markdown = [
      "# Title",
      "",
      "- one",
      "- two",
      "",
      "1. first",
      "2. second",
      "",
      "```ts",
      "const value = 1;",
      "```",
    ].join("\n");

    const doc = fromMarkdown(markdown);
    validateDoc(doc);
    expect(toMarkdown(doc)).toBe(markdown);
    expect(toPlainText(doc)).toContain("const value = 1;");
  });

  it("extracts mentions, issue references, and page links", () => {
    const doc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Hi " },
            { type: "mention", attrs: { id: "user-1", label: "Taro" } },
            { type: "issueReference", attrs: { issueId: "issue-1", key: "PROJ-1" } },
            { type: "pageLink", attrs: { pageId: "page-1", title: "Design" } },
          ],
        },
      ],
    };

    expect(extractReferences(doc)).toEqual([
      { type: "mention", id: "user-1", label: "Taro" },
      { type: "issue", id: "issue-1", label: "PROJ-1" },
      { type: "page", id: "page-1", label: "Design" },
    ]);
  });
});
