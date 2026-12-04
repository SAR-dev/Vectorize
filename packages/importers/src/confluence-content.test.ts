import type { JSONContent } from "@app/editor";
import { describe, expect, it } from "vitest";
import type { ConfluencePageItem } from "./confluence";
import { confluenceBodyToDoc } from "./confluence-content";

function page(body: ConfluencePageItem["body"]): ConfluencePageItem {
  return {
    id: "page-1",
    title: "Fixture page",
    spaceId: "space-1",
    version: { number: 1, createdAt: "2026-01-01T00:00:00.000Z" },
    body,
  };
}

function nodeTypes(node: JSONContent, types: string[] = []): string[] {
  if (node.type) {
    types.push(node.type);
  }
  for (const child of node.content ?? []) {
    nodeTypes(child, types);
  }
  return types;
}

function macroNames(doc: JSONContent): string[] {
  const names: string[] = [];
  const visit = (node: JSONContent) => {
    if (node.type === "unsupportedMacro" && typeof node.attrs?.name === "string") {
      names.push(node.attrs.name);
    }
    for (const child of node.content ?? []) {
      visit(child);
    }
  };
  visit(doc);
  return names;
}

describe("confluenceBodyToDoc", () => {
  it("converts ADF with Japanese text", () => {
    const result = confluenceBodyToDoc(
      page({
        atlas_doc_format: {
          value: JSON.stringify({
            type: "doc",
            version: 1,
            content: [
              {
                type: "heading",
                attrs: { level: 1 },
                content: [{ type: "text", text: "設計方針" }],
              },
              {
                type: "paragraph",
                content: [{ type: "text", text: "認証と検索の境界を整理します。" }],
              },
            ],
          }),
        },
      }),
    );

    expect(result.format).toBe("adf");
    expect(result.warnings).toEqual([]);
    expect(result.bodyText).toContain("設計方針");
    expect(result.bodyText).toContain("認証と検索の境界を整理します。");
  });

  it("falls back to storage when the ADF payload is malformed", () => {
    const result = confluenceBodyToDoc(
      page({
        atlas_doc_format: { value: "{not json" },
        storage: { value: "<p>ストレージ本文</p>" },
      }),
    );

    expect(result.format).toBe("storage");
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("ADF conversion failed");
    expect(result.bodyText).toContain("ストレージ本文");
  });

  it("maps supported macros and names unsupported ones", () => {
    const result = confluenceBodyToDoc(
      page({
        storage: {
          value: [
            '<ac:structured-macro ac:name="info"><ac:rich-text-body><p>注意事項</p></ac:rich-text-body></ac:structured-macro>',
            '<ac:structured-macro ac:name="expand"><ac:rich-text-body><p>詳細</p></ac:rich-text-body></ac:structured-macro>',
            '<ac:structured-macro ac:name="code"><ac:parameter ac:name="language">ts</ac:parameter><ac:plain-text-body>const x = 1;</ac:plain-text-body></ac:structured-macro>',
            '<ac:structured-macro ac:name="jira"><ac:parameter ac:name="key">PROJ-1</ac:parameter></ac:structured-macro>',
          ].join(""),
        },
      }),
    );

    const types = nodeTypes(result.doc);
    expect(result.format).toBe("storage");
    expect(types).toContain("callout");
    expect(types).toContain("toggle");
    expect(types).toContain("codeBlock");
    expect(macroNames(result.doc)).toEqual(["jira"]);
    expect(result.bodyText).toContain("注意事項");
    expect(result.bodyText).toContain("const x = 1;");
  });

  it("returns an empty document when no body is available", () => {
    const result = confluenceBodyToDoc(page(undefined));

    expect(result.format).toBe("empty");
    expect(result.bodyText).toBe("");
    expect(result.doc.type).toBe("doc");
  });
});
