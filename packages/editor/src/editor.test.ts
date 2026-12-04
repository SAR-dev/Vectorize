import { generateJSON } from "@tiptap/html";
import { describe, expect, it } from "vitest";
import {
  docFromText,
  EditorValidationError,
  extractReferences,
  fromMarkdown,
  toMarkdown,
  toPlainText,
  validateDoc,
  wikiToMarkdown,
} from "./index";
import { editorExtensions } from "./schema";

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

  it("converts Jira/wiki-like markup via wikiToMarkdown into Markdown then doc", () => {
    const wiki = [
      "h1. 設計メモ",
      "",
      "* 項目A",
      "* 項目B",
      "",
      "{code:ts}",
      'const x = "日本語";',
      "{code}",
    ].join("\n");
    const md = wikiToMarkdown(wiki);
    const doc = fromMarkdown(md);
    validateDoc(doc);
    const text = toPlainText(doc);
    expect(text).toContain("設計メモ");
    expect(text).toContain("項目A");
    expect(text).toContain("日本語");
  });

  it("validates callouts, toggles, attachments, macros, and tables", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "callout", attrs: { type: "warning" }, content: [{ type: "paragraph" }] },
        { type: "toggle", attrs: { open: true }, content: [{ type: "paragraph" }] },
        { type: "attachment", attrs: { id: "a1", filename: "請求書.pdf" } },
        {
          type: "paragraph",
          content: [{ type: "unsupportedMacro", attrs: { name: "jira-macro" } }],
        },
        {
          type: "table",
          content: [
            {
              type: "tableRow",
              content: [
                { type: "tableHeader", content: [{ type: "paragraph" }] },
                { type: "tableCell", content: [{ type: "paragraph" }] },
              ],
            },
          ],
        },
      ],
    };

    expect(() => validateDoc(doc)).not.toThrow();
  });

  it("cleans pasted HTML down to schema nodes", () => {
    const doc = generateJSON(
      `<h1>Title</h1><p>Hello <strong>world</strong><script>alert(1)</script></p><marquee>legacy</marquee>`,
      editorExtensions,
    );
    validateDoc(doc);
    const serialized = JSON.stringify(doc);
    expect(serialized).not.toContain("script");
    expect(serialized).not.toContain("marquee");
    expect(toPlainText(doc)).toContain("world");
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
