import type { JSONContent } from "@tiptap/core";
import { type HTMLElement, type Node, parse } from "node-html-parser";

function isElement(node: Node): node is HTMLElement {
  return node.nodeType === 1;
}

function tag(node: HTMLElement): string {
  return node.rawTagName.toLowerCase();
}

function elementChildren(node: HTMLElement | null | undefined): HTMLElement[] {
  return (node?.childNodes ?? []).filter(isElement);
}

function findDescendant(node: HTMLElement, name: string): HTMLElement | null {
  for (const child of elementChildren(node)) {
    if (tag(child) === name) {
      return child;
    }
    const found = findDescendant(child, name);
    if (found) {
      return found;
    }
  }
  return null;
}

function textWithBreaks(text: string, marks: JSONContent["marks"]): JSONContent[] {
  const parts = text.replaceAll("\r\n", "\n").split("\n");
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

function addMark(marks: JSONContent["marks"], mark: NonNullable<JSONContent["marks"]>[number]) {
  const current = marks ?? [];
  return current.some((existing) => existing.type === mark.type) ? current : [...current, mark];
}

function unsupportedInline(name: string): JSONContent {
  return { type: "unsupportedMacro", attrs: { name } };
}

function unsupportedBlock(name: string): JSONContent {
  return { type: "paragraph", content: [unsupportedInline(name)] };
}

function inlineNodes(nodes: Node[], marks: JSONContent["marks"] = []): JSONContent[] {
  const result: JSONContent[] = [];

  for (const node of nodes) {
    if (!isElement(node)) {
      result.push(...textWithBreaks(node.textContent ?? "", marks));
      continue;
    }

    const name = tag(node);
    switch (name) {
      case "br":
        result.push({ type: "hardBreak" });
        break;
      case "strong":
      case "b":
        result.push(...inlineNodes(node.childNodes, addMark(marks, { type: "bold" })));
        break;
      case "em":
      case "i":
        result.push(...inlineNodes(node.childNodes, addMark(marks, { type: "italic" })));
        break;
      case "s":
      case "strike":
        result.push(...inlineNodes(node.childNodes, addMark(marks, { type: "strike" })));
        break;
      case "code":
        result.push(...inlineNodes(node.childNodes, addMark(marks, { type: "code" })));
        break;
      case "a": {
        const href = node.getAttribute("href");
        result.push(
          ...inlineNodes(
            node.childNodes,
            href ? addMark(marks, { type: "link", attrs: { href } }) : marks,
          ),
        );
        break;
      }
      case "ac:link": {
        const page = findDescendant(node, "ri:page");
        const issue = findDescendant(node, "ri:issue");
        if (page) {
          result.push({
            type: "pageLink",
            attrs: {
              pageId: page.getAttribute("ri:content-id") ?? null,
              title: page.getAttribute("ri:content-title") ?? page.textContent ?? "",
            },
          });
        } else if (issue) {
          result.push({
            type: "issueReference",
            attrs: { issueId: null, key: issue.getAttribute("ri:key") ?? "" },
          });
        } else {
          result.push(...inlineNodes(node.childNodes, marks));
        }
        break;
      }
      case "ac:image": {
        const attachment = findDescendant(node, "ri:attachment");
        const external = findDescendant(node, "ri:url");
        const filename =
          attachment?.getAttribute("ri:filename") ??
          external?.getAttribute("ri:value")?.split("/").at(-1) ??
          "Image";
        result.push({ type: "text", text: `[${filename}]`, marks });
        break;
      }
      case "ac:emoticon":
        result.push({ type: "text", text: node.getAttribute("ac:short-name") ?? "", marks });
        break;
      case "ac:inline-comment-marker":
        result.push(...inlineNodes(node.childNodes, marks));
        break;
      case "script":
      case "style":
      case "iframe":
      case "object":
      case "embed":
        break;
      default:
        result.push(...inlineNodes(node.childNodes, marks));
        break;
    }
  }

  return result;
}

function paragraph(nodes: Node[]): JSONContent {
  const content = inlineNodes(nodes);
  return { type: "paragraph", content: content.length > 0 ? content : undefined };
}

function nonEmpty(blocks: JSONContent[]): JSONContent[] {
  return blocks.length > 0 ? blocks : [{ type: "paragraph" }];
}

function listItems(node: HTMLElement): JSONContent[] {
  return elementChildren(node)
    .filter((child) => tag(child) === "li")
    .map((item) => ({
      type: "listItem",
      content: nonEmpty(blockNodes(item.childNodes)),
    }));
}

function tableCell(node: HTMLElement): JSONContent {
  return {
    type: tag(node) === "th" ? "tableHeader" : "tableCell",
    attrs: {
      colspan: Number(node.getAttribute("colspan") ?? 1),
      rowspan: Number(node.getAttribute("rowspan") ?? 1),
    },
    content: nonEmpty(blockNodes(node.childNodes)),
  };
}

function macro(node: HTMLElement): JSONContent[] {
  const name = (node.getAttribute("ac:name") ?? "macro").toLowerCase();

  if (name === "info" || name === "note" || name === "warning" || name === "tip") {
    return [
      {
        type: "callout",
        attrs: { type: name },
        content: nonEmpty(blockNodes(findDescendant(node, "ac:rich-text-body")?.childNodes ?? [])),
      },
    ];
  }

  if (name === "expand") {
    return [
      {
        type: "toggle",
        attrs: { open: true },
        content: nonEmpty(blockNodes(findDescendant(node, "ac:rich-text-body")?.childNodes ?? [])),
      },
    ];
  }

  if (name === "code") {
    const language =
      elementChildren(node)
        .find(
          (child) => tag(child) === "ac:parameter" && child.getAttribute("ac:name") === "language",
        )
        ?.textContent?.trim() ?? "";
    const code = findDescendant(node, "ac:plain-text-body")?.textContent ?? "";
    return [
      {
        type: "codeBlock",
        attrs: { language },
        content: code ? [{ type: "text", text: code }] : undefined,
      },
    ];
  }

  return [unsupportedBlock(name)];
}

function taskList(node: HTMLElement): JSONContent {
  return {
    type: "taskList",
    content: elementChildren(node)
      .filter((child) => tag(child) === "ac:task")
      .map((task) => ({
        type: "taskItem",
        attrs: {
          checked: ["complete", "done"].includes(
            findDescendant(task, "ac:task-status")?.textContent?.trim().toLowerCase() ?? "",
          ),
        },
        content: nonEmpty(
          blockNodes(findDescendant(task, "ac:task-body")?.childNodes ?? task.childNodes),
        ),
      })),
  };
}

function imageBlock(node: HTMLElement): JSONContent {
  const attachment = findDescendant(node, "ri:attachment");
  const external = findDescendant(node, "ri:url");
  const filename =
    attachment?.getAttribute("ri:filename") ??
    external?.getAttribute("ri:value")?.split("/").at(-1) ??
    "Image";

  return {
    type: "attachment",
    attrs: { id: null, filename },
  };
}

function blockNode(node: Node): JSONContent[] {
  if (!isElement(node)) {
    const text = node.textContent?.trim();
    return text ? [{ type: "paragraph", content: [{ type: "text", text }] }] : [];
  }

  const name = tag(node);
  switch (name) {
    case "p":
      return [paragraph(node.childNodes)];
    case "h1":
    case "h2":
    case "h3":
    case "h4":
    case "h5":
    case "h6": {
      const level = Math.min(Number(name.slice(1)), 3);
      const content = inlineNodes(node.childNodes);
      return [
        { type: "heading", attrs: { level }, content: content.length > 0 ? content : undefined },
      ];
    }
    case "ul":
      return [{ type: "bulletList", content: listItems(node) }];
    case "ol":
      return [{ type: "orderedList", content: listItems(node) }];
    case "blockquote":
      return [{ type: "blockquote", content: nonEmpty(blockNodes(node.childNodes)) }];
    case "pre":
      return [
        {
          type: "codeBlock",
          attrs: { language: "" },
          content: node.textContent ? [{ type: "text", text: node.textContent }] : undefined,
        },
      ];
    case "table":
      return [
        {
          type: "table",
          content: elementChildren(node)
            .filter((row) => tag(row) === "tr")
            .map((row) => ({
              type: "tableRow",
              content: elementChildren(row)
                .filter((cell) => tag(cell) === "td" || tag(cell) === "th")
                .map(tableCell),
            })),
        },
      ];
    case "hr":
      return [{ type: "horizontalRule" }];
    case "ac:image":
      return [imageBlock(node)];
    case "ac:structured-macro":
      return macro(node);
    case "ac:task-list":
      return [taskList(node)];
    case "ac:link": {
      const inline = inlineNodes([node]);
      return inline.length > 0 ? [{ type: "paragraph", content: inline }] : [];
    }
    case "script":
    case "style":
    case "iframe":
    case "object":
    case "embed":
      return [];
    default:
      return blockNodes(node.childNodes);
  }
}

function blockNodes(nodes: Node[]): JSONContent[] {
  return nodes.flatMap(blockNode);
}

/**
 * Converts Confluence storage XHTML into the v1 editor schema using an allow-list. Scripts, inline
 * styles, event handlers, and unknown elements are dropped or replaced with named placeholders.
 */
export function storageToDoc(xhtml: string): JSONContent {
  const root = parse(xhtml ?? "", { blockTextElements: { script: true, style: true, pre: true } });
  const content = blockNodes(root.childNodes);
  return {
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph" }],
  };
}
