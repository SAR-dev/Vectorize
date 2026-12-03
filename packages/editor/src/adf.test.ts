import { describe, expect, it } from "vitest";
import { adfToDoc } from "./adf";
import { extractReferences, toPlainText } from "./convert";
import { validateDoc } from "./validate";

const adf = {
  type: "doc",
  version: 1,
  content: [
    {
      type: "heading",
      attrs: { level: 2 },
      content: [{ type: "text", text: "システム設計書の更新" }],
    },
    {
      type: "paragraph",
      content: [
        { type: "text", text: "設計方針 ", marks: [{ type: "strong" }] },
        { type: "text", text: "と ", marks: [{ type: "em" }] },
        {
          type: "text",
          text: "リンク",
          marks: [{ type: "link", attrs: { href: "https://example.com" } }],
        },
        { type: "mention", attrs: { id: "user-1", text: "佐藤" } },
        { type: "emoji", attrs: { shortName: ":wave:" } },
      ],
    },
    {
      type: "taskList",
      content: [
        {
          type: "taskItem",
          attrs: { state: "DONE" },
          content: [{ type: "paragraph", content: [{ type: "text", text: "レビュー" }] }],
        },
        {
          type: "taskItem",
          attrs: { state: "TODO" },
          content: [{ type: "paragraph", content: [{ type: "text", text: "実装" }] }],
        },
      ],
    },
    {
      type: "table",
      content: [
        {
          type: "tableRow",
          content: [
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "項目" }] }],
            },
            {
              type: "tableHeader",
              content: [{ type: "paragraph", content: [{ type: "text", text: "値" }] }],
            },
          ],
        },
        {
          type: "tableRow",
          content: [
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "設計" }] }],
            },
            {
              type: "tableCell",
              content: [{ type: "paragraph", content: [{ type: "text", text: "承認済み" }] }],
            },
          ],
        },
      ],
    },
    {
      type: "codeBlock",
      attrs: { language: "typescript" },
      content: [{ type: "text", text: "const 設計 = true;" }],
    },
    {
      type: "panel",
      attrs: { panelType: "warning" },
      content: [{ type: "paragraph", content: [{ type: "text", text: "注意" }] }],
    },
    {
      type: "expand",
      content: [{ type: "paragraph", content: [{ type: "text", text: "詳細" }] }],
    },
    { type: "extension", attrs: { extensionKey: "toc" } },
    {
      type: "mediaSingle",
      content: [{ type: "media", attrs: { type: "file", id: "media-1", alt: "設計図.png" } }],
    },
  ],
};

describe("adfToDoc", () => {
  it("converts a Japanese ADF fixture into a valid document", () => {
    const doc = adfToDoc(adf);
    validateDoc(doc);

    const types = JSON.stringify(doc);
    expect(types).toContain('"type":"taskList"');
    expect(types).toContain('"type":"table"');
    expect(types).toContain('"type":"unsupportedMacro"');
    expect(types).toContain('"type":"attachment"');
    expect(types).toContain('"type":"callout"');
    expect(types).toContain('"type":"toggle"');
    expect(toPlainText(doc)).toContain("システム設計書の更新");
    expect(toPlainText(doc)).toContain("設計方針");
    expect(extractReferences(doc)).toEqual([{ type: "mention", id: "user-1", label: "佐藤" }]);
  });

  it("turns unknown nodes into named placeholders instead of raw HTML", () => {
    const doc = adfToDoc({
      type: "doc",
      content: [{ type: "mysteryWidget", attrs: { html: "<script>alert(1)</script>" } }],
    });
    validateDoc(doc);
    expect(JSON.stringify(doc)).toContain('"name":"mysteryWidget"');
    expect(JSON.stringify(doc)).not.toContain("<script>");
  });

  it("accepts non-document input without throwing", () => {
    const doc = adfToDoc({ type: "paragraph", content: [{ type: "text", text: "orphan" }] });
    validateDoc(doc);
    expect(toPlainText(doc)).toContain("orphan");
  });
});
