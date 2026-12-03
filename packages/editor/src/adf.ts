import type { JSONContent } from "@tiptap/core";

type AdfMark = {
  type?: string;
  attrs?: Record<string, unknown>;
};

export type AdfNode = {
  type?: string;
  text?: string;
  content?: AdfNode[];
  marks?: AdfMark[];
  attrs?: Record<string, unknown>;
};

function stringAttr(node: AdfNode, key: string): string | null {
  const value = node.attrs?.[key];
  return typeof value === "string" ? value : null;
}

function textContent(node: AdfNode): string {
  if (node.type === "text") {
    return node.text ?? "";
  }

  return (node.content ?? []).map(textContent).join("");
}

function convertMarks(marks: AdfMark[] | undefined): JSONContent["marks"] | undefined {
  if (!marks || marks.length === 0) {
    return undefined;
  }

  const result: NonNullable<JSONContent["marks"]> = [];

  for (const mark of marks) {
    switch (mark.type) {
      case "strong":
        result.push({ type: "bold" });
        break;
      case "em":
        result.push({ type: "italic" });
        break;
      case "strike":
        result.push({ type: "strike" });
        break;
      case "code":
        result.push({ type: "code" });
        break;
      case "link": {
        const href = typeof mark.attrs?.href === "string" ? mark.attrs.href : null;
        if (href) {
          result.push({ type: "link", attrs: { href } });
        }
        break;
      }
      case "backgroundColor": {
        const color = typeof mark.attrs?.color === "string" ? mark.attrs.color : null;
        result.push({ type: "highlight", attrs: color ? { color } : {} });
        break;
      }
      default:
        break;
    }
  }

  return result.length > 0 ? result : undefined;
}

function unsupportedInline(name: string): JSONContent {
  return { type: "unsupportedMacro", attrs: { name } };
}

function unsupportedBlock(name: string): JSONContent {
  return {
    type: "paragraph",
    content: [unsupportedInline(name)],
  };
}

function linkText(text: string, href: string): JSONContent {
  return text
    ? { type: "text", text, marks: [{ type: "link", attrs: { href } }] }
    : unsupportedInline("link");
}

function textWithBreaks(value: string, marks: JSONContent["marks"]): JSONContent[] {
  const parts = value.split("\n");
  const result: JSONContent[] = [];

  parts.forEach((part, index) => {
    if (part) {
      result.push({ type: "text", text: part, marks });
    }
    if (index < parts.length - 1) {
      result.push({ type: "hardBreak" });
    }
  });

  return result;
}

function convertInline(nodes: AdfNode[] | undefined): JSONContent[] {
  const result: JSONContent[] = [];

  for (const node of nodes ?? []) {
    switch (node.type) {
      case "text":
        result.push(...textWithBreaks(node.text ?? "", convertMarks(node.marks)));
        break;
      case "hardBreak":
        result.push({ type: "hardBreak" });
        break;
      case "mention":
        result.push({
          type: "mention",
          attrs: {
            id: stringAttr(node, "id"),
            label: stringAttr(node, "text") ?? stringAttr(node, "displayName") ?? "",
          },
        });
        break;
      case "emoji":
        result.push({
          type: "text",
          text: stringAttr(node, "shortName") ?? stringAttr(node, "text") ?? "",
        });
        break;
      case "status":
        result.push({ type: "text", text: stringAttr(node, "text") ?? "" });
        break;
      case "date":
        result.push({ type: "text", text: stringAttr(node, "timestamp") ?? "" });
        break;
      case "inlineCard":
      case "blockCard":
      case "embedCard": {
        const url = stringAttr(node, "url");
        result.push(url ? linkText(url, url) : unsupportedInline(node.type));
        break;
      }
      case "inlineExtension":
      case "extension":
      case "bodiedExtension":
        result.push(
          unsupportedInline(
            stringAttr(node, "extensionKey") ?? stringAttr(node, "extensionType") ?? node.type,
          ),
        );
        break;
      default:
        if (node.content) {
          result.push(...convertInline(node.content));
        } else {
          result.push(unsupportedInline(node.type ?? "unknown"));
        }
        break;
    }
  }

  return result;
}

function nonEmptyBlocks(blocks: JSONContent[]): JSONContent[] {
  return blocks.length > 0 ? blocks : [{ type: "paragraph" }];
}

function listItem(blocks: JSONContent[]): JSONContent {
  return {
    type: "listItem",
    content: nonEmptyBlocks(blocks),
  };
}

function mediaBlocks(node: AdfNode): JSONContent[] {
  if (node.type === "mediaGroup" || node.type === "mediaSingle") {
    return (node.content ?? []).flatMap(mediaBlocks);
  }

  if (node.type !== "media") {
    return [];
  }

  const mediaType = stringAttr(node, "type");
  const url = stringAttr(node, "url");
  const alt = stringAttr(node, "alt") ?? stringAttr(node, "id") ?? "Attachment";

  if (mediaType === "external" && url) {
    return [{ type: "image", attrs: { src: url, alt } }];
  }

  return [
    {
      type: "attachment",
      attrs: { id: stringAttr(node, "id"), filename: alt },
    },
  ];
}

function convertBlock(node: AdfNode): JSONContent[] {
  switch (node.type) {
    case "paragraph":
      return [{ type: "paragraph", content: convertInline(node.content) }];
    case "heading": {
      const level = Number(node.attrs?.level ?? 1);
      return [
        {
          type: "heading",
          attrs: { level: Math.min(Math.max(level, 1), 3) },
          content: convertInline(node.content),
        },
      ];
    }
    case "bulletList":
      return [
        {
          type: "bulletList",
          content: (node.content ?? []).map((item) => listItem(convertBlocks(item.content))),
        },
      ];
    case "orderedList":
      return [
        {
          type: "orderedList",
          content: (node.content ?? []).map((item) => listItem(convertBlocks(item.content))),
        },
      ];
    case "taskList":
      return [
        {
          type: "taskList",
          content: (node.content ?? []).map((item) => ({
            type: "taskItem",
            attrs: { checked: item.attrs?.state === "DONE" },
            content:
              convertBlocks(item.content).length > 0
                ? convertBlocks(item.content)
                : [{ type: "paragraph" }],
          })),
        },
      ];
    case "blockquote":
      return [{ type: "blockquote", content: nonEmptyBlocks(convertBlocks(node.content)) }];
    case "codeBlock":
      return [
        {
          type: "codeBlock",
          attrs: {
            language: stringAttr(node, "language") ?? "",
          },
          content: node.content
            ? node.content
                .filter((child) => child.text)
                .map((child) => ({ type: "text", text: child.text }))
            : undefined,
        },
      ];
    case "rule":
      return [{ type: "horizontalRule" }];
    case "panel":
      return [
        {
          type: "callout",
          attrs: { type: stringAttr(node, "panelType") ?? "note" },
          content: nonEmptyBlocks(convertBlocks(node.content)),
        },
      ];
    case "expand":
      return [
        {
          type: "toggle",
          attrs: { open: true },
          content: nonEmptyBlocks(convertBlocks(node.content)),
        },
      ];
    case "mediaSingle":
    case "mediaGroup":
    case "media":
      return mediaBlocks(node);
    case "table":
      return [
        {
          type: "table",
          content: (node.content ?? []).map((row) => ({
            type: "tableRow",
            content: (row.content ?? []).map((cell) => ({
              type: cell.type === "tableHeader" ? "tableHeader" : "tableCell",
              attrs: {
                colspan: Number(cell.attrs?.colspan ?? 1),
                rowspan: Number(cell.attrs?.rowspan ?? 1),
              },
              content: nonEmptyBlocks(convertBlocks(cell.content)),
            })),
          })),
        },
      ];
    case "decisionList":
      return [
        {
          type: "bulletList",
          content: (node.content ?? []).map((item) =>
            listItem([{ type: "paragraph", content: convertInline(item.content) }]),
          ),
        },
      ];
    case "extension":
    case "bodiedExtension":
      return [unsupportedBlock(stringAttr(node, "extensionKey") ?? node.type ?? "unknown")];
    default:
      return [unsupportedBlock(node.type ?? "unknown")];
  }
}

function convertBlocks(nodes: AdfNode[] | undefined): JSONContent[] {
  return (nodes ?? []).flatMap(convertBlock);
}

/**
 * Converts Atlassian Document Format into the v1 editor schema. Unknown nodes become named macro
 * placeholders instead of raw HTML. The result should still pass `validateDoc` before a write.
 */
export function adfToDoc(adf: unknown): JSONContent {
  const root =
    typeof adf === "object" && adf !== null && "type" in adf
      ? (adf as AdfNode)
      : { type: "doc", content: [] };

  if (root.type !== "doc") {
    const blocks = convertBlock(root);
    return {
      type: "doc",
      content: blocks.length > 0 ? blocks : [unsupportedBlock(root.type ?? "unknown")],
    };
  }

  const content = convertBlocks(root.content);
  return {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  };
}

export function adfPlainText(adf: unknown): string {
  const root =
    typeof adf === "object" && adf !== null && "type" in adf
      ? (adf as AdfNode)
      : { type: "doc", content: [] };
  return textContent(root).replace(/\s+/g, " ").trim();
}
