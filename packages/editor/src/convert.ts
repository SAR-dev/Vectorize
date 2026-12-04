import type { JSONContent } from "@tiptap/core";

export type EditorReference = {
  type: "mention" | "issue" | "page";
  id: string;
  label?: string;
};

const blockTypes = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "taskList",
  "listItem",
  "taskItem",
  "blockquote",
  "codeBlock",
  "horizontalRule",
  "table",
  "tableRow",
]);

const doubleBreakTypes = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "taskList",
  "blockquote",
  "codeBlock",
  "table",
]);

export function docFromText(text: string): JSONContent {
  const paragraphs = text.split(/\n{2,}/).map((paragraph) => paragraph.trim());
  return {
    type: "doc",
    content:
      paragraphs.filter(Boolean).length > 0
        ? paragraphs.filter(Boolean).map((paragraph) => ({
            type: "paragraph",
            content: [{ type: "text", text: paragraph }],
          }))
        : [{ type: "paragraph" }],
  };
}

export function toPlainText(doc: JSONContent | null | undefined): string {
  if (!doc) {
    return "";
  }

  return textOf(doc)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function textOf(node: JSONContent): string {
  if (node.type === "text") {
    return node.text ?? "";
  }

  if (node.type === "mention") {
    return `@${String(node.attrs?.label ?? "")}`;
  }

  if (node.type === "issueReference") {
    return String(node.attrs?.key ?? "");
  }

  if (node.type === "pageLink") {
    return String(node.attrs?.title ?? "");
  }

  const children = (node.content ?? []).map(textOf).join("");

  if (node.type === "hardBreak") {
    return "\n";
  }

  if (node.type === "horizontalRule") {
    return "\n---\n";
  }

  if (doubleBreakTypes.has(node.type ?? "")) {
    return `${children}\n\n`;
  }

  return blockTypes.has(node.type ?? "") ? `${children}\n` : children;
}

export function extractReferences(doc: JSONContent | null | undefined): EditorReference[] {
  const references = new Map<string, EditorReference>();

  function visit(node: JSONContent): void {
    if (node.type === "mention") {
      const id = String(node.attrs?.id ?? "");
      if (id) {
        references.set(`mention:${id}`, {
          type: "mention",
          id,
          label: String(node.attrs?.label ?? ""),
        });
      }
    }

    if (node.type === "issueReference") {
      const id = String(node.attrs?.issueId ?? "");
      if (id) {
        references.set(`issue:${id}`, {
          type: "issue",
          id,
          label: String(node.attrs?.key ?? ""),
        });
      }
    }

    if (node.type === "pageLink") {
      const id = String(node.attrs?.pageId ?? "");
      if (id) {
        references.set(`page:${id}`, {
          type: "page",
          id,
          label: String(node.attrs?.title ?? ""),
        });
      }
    }

    for (const child of node.content ?? []) {
      visit(child);
    }
  }

  visit(doc ?? { type: "doc" });
  return [...references.values()];
}

function markText(text: string, marks: JSONContent["marks"]): string {
  let result = text;

  for (const mark of marks ?? []) {
    switch (mark.type) {
      case "bold":
        result = `**${result}**`;
        break;
      case "italic":
        result = `*${result}*`;
        break;
      case "strike":
        result = `~~${result}~~`;
        break;
      case "code":
        result = `\`${result}\``;
        break;
      case "link":
        result = `[${result}](${String(mark.attrs?.href ?? "")})`;
        break;
      default:
        break;
    }
  }

  return result;
}

function inlineMarkdown(node: JSONContent): string {
  if (node.type === "text") {
    return markText(node.text ?? "", node.marks);
  }

  if (node.type === "hardBreak") {
    return "  \n";
  }

  return (node.content ?? []).map(inlineMarkdown).join("");
}

export function toMarkdown(doc: JSONContent | null | undefined): string {
  if (!doc) {
    return "";
  }

  return (doc.content ?? []).map(blockMarkdown).join("\n\n").trim();
}

function blockMarkdown(node: JSONContent): string {
  switch (node.type) {
    case "heading": {
      const level = Math.min(Math.max(Number(node.attrs?.level ?? 1), 1), 3);
      return `${"#".repeat(level)} ${inlineMarkdown(node)}`;
    }
    case "paragraph":
      return inlineMarkdown(node);
    case "bulletList":
      return (node.content ?? [])
        .map((item) => `- ${(item.content ?? []).map(blockMarkdown).join("\n  ")}`)
        .join("\n");
    case "orderedList":
      return (node.content ?? [])
        .map(
          (item, index) => `${index + 1}. ${(item.content ?? []).map(blockMarkdown).join("\n   ")}`,
        )
        .join("\n");
    case "taskList":
      return (node.content ?? [])
        .map((item) => `${item.attrs?.checked ? "- [x]" : "- [ ]"} ${inlineMarkdown(item)}`)
        .join("\n");
    case "blockquote":
      return (node.content ?? []).map((child) => `> ${blockMarkdown(child)}`).join("\n");
    case "codeBlock": {
      const language = String(node.attrs?.language ?? "");
      return `\`\`\`${language}\n${(node.content ?? []).map((child) => child.text ?? "").join("")}\n\`\`\``;
    }
    case "horizontalRule":
      return "---";
    default:
      return (node.content ?? []).map(blockMarkdown).join("\n");
  }
}

/**
 * A deliberately small Markdown reader for imported/simple content. It covers the structures the
 * product writes today; tables, mentions, and task lists are not reconstructed here.
 */
export function fromMarkdown(markdown: string): JSONContent {
  const lines = markdown.replaceAll("\r\n", "\n").split("\n");
  const content: JSONContent[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";

    if (!line.trim()) {
      index += 1;
      continue;
    }

    if (line.startsWith("```")) {
      const language = line.slice(3).trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? "").startsWith("```")) {
        code.push(lines[index] ?? "");
        index += 1;
      }
      index += 1;
      content.push({
        type: "codeBlock",
        attrs: { language },
        content: code.length > 0 ? [{ type: "text", text: code.join("\n") }] : undefined,
      });
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      content.push({
        type: "heading",
        attrs: { level: heading[1]?.length ?? 1 },
        content: [{ type: "text", text: heading[2] ?? "" }],
      });
      index += 1;
      continue;
    }

    if (line.trim() === "---") {
      content.push({ type: "horizontalRule" });
      index += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      content.push({
        type: "blockquote",
        content: [{ type: "paragraph", content: [{ type: "text", text: line.slice(2) }] }],
      });
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: JSONContent[] = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index] ?? "")) {
        const item = (lines[index] ?? "").replace(/^[-*]\s+/, "");
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: item }] }],
        });
        index += 1;
      }
      content.push({ type: "bulletList", content: items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: JSONContent[] = [];
      while (index < lines.length && /^\d+\.\s+/.test(lines[index] ?? "")) {
        const item = (lines[index] ?? "").replace(/^\d+\.\s+/, "");
        items.push({
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: item }] }],
        });
        index += 1;
      }
      content.push({ type: "orderedList", content: items });
      continue;
    }

    content.push({ type: "paragraph", content: [{ type: "text", text: line }] });
    index += 1;
  }

  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}

/**
 * Minimal wiki→Markdown pre-pass for Jira/Confluence wiki-ish markup (best-effort).
 * Covers: h1..h6., * / # lists, {code[:lang]}…{code}, horizontal rule ----, basic bold (*text*) / italic (_text_).
 * Documented limitations: tables/macros beyond {code} are not converted here.
 */
export function wikiToMarkdown(wiki: string): string {
  const text = wiki.replaceAll("\r\n", "\n");
  const lines = text.split("\n");
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    // {code:lang} or {code}
    const codeOpen = /^\{code(?::([^}]*))?\}\s*$/i.exec(line.trim());
    if (codeOpen) {
      const lang = (codeOpen[1] ?? "").trim();
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length) {
        const cur = lines[i] ?? "";
        if (/^\{code\}\s*$/i.test(cur.trim())) {
          i += 1;
          break;
        }
        codeLines.push(cur);
        i += 1;
      }
      out.push(`\`\`\`${lang}`);
      out.push(...codeLines);
      out.push("```");
      continue;
    }

    // Headings: h1. ... h6.
    const h = /^h([1-6])\.\s*(.*)$/.exec(line);
    if (h) {
      const level = Math.min(Math.max(Number(h[1]), 1), 6);
      out.push(`${"#".repeat(level)} ${h[2] ?? ""}`);
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^-{4,}$/.test(line.trim())) {
      out.push("---");
      i += 1;
      continue;
    }

    // Lists: * item, ** item (treat as bullet), # item (ordered)
    if (/^\*+\s+/.test(line)) {
      const item = line.replace(/^\*+\s+/, "");
      out.push(`- ${inlineWikiMarks(item)}`);
      i += 1;
      continue;
    }
    if (/^#+\s+/.test(line)) {
      const item = line.replace(/^#+\s+/, "");
      out.push(`1. ${inlineWikiMarks(item)}`);
      i += 1;
      continue;
    }

    out.push(inlineWikiMarks(line));
    i += 1;
  }

  return out.join("\n");
}

function inlineWikiMarks(s: string): string {
  // Bold *text* (avoid ** already markdown-ish). Italic _text_.
  let r = s.replace(/\*(?!\*)([^*]+)\*(?!\*)/g, "**$1**");
  r = r.replace(/_([^_]+)_/g, "*$1*");
  return r;
}
