import { mergeAttributes, Node } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { TableKit } from "@tiptap/extension-table";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import StarterKit from "@tiptap/starter-kit";

const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { type: { default: "note" } };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-type": "callout" }), 0];
  },
});

const Toggle = Node.create({
  name: "toggle",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return { open: { default: true } };
  },
  parseHTML() {
    return [{ tag: 'details[data-type="toggle"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["details", mergeAttributes(HTMLAttributes, { "data-type": "toggle" }), 0];
  },
});

const Attachment = Node.create({
  name: "attachment",
  group: "block",
  atom: true,
  addAttributes() {
    return { id: { default: null }, filename: { default: null } };
  },
  parseHTML() {
    return [{ tag: 'div[data-type="attachment"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const id = HTMLAttributes.id ? String(HTMLAttributes.id) : "";
    const label = String(HTMLAttributes.filename ?? "Attachment");

    if (!id) {
      return ["span", mergeAttributes(HTMLAttributes, { "data-type": "attachment" }), label];
    }

    return [
      "a",
      mergeAttributes(HTMLAttributes, {
        "data-type": "attachment",
        href: `/api/files/${encodeURIComponent(id)}`,
      }),
      label,
    ];
  },
});

const UnsupportedMacro = Node.create({
  name: "unsupportedMacro",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { name: { default: null } };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="macro"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-type": "macro" }),
      String(HTMLAttributes.name ?? "Unsupported macro"),
    ];
  },
});

const Mention = Node.create({
  name: "mention",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      id: { default: null },
      label: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="mention"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-type": "mention" }),
      `@${String(HTMLAttributes.label ?? "")}`,
    ];
  },
});

const IssueReference = Node.create({
  name: "issueReference",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      issueId: { default: null },
      key: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="issue"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-type": "issue" }),
      String(HTMLAttributes.key ?? ""),
    ];
  },
});

const PageLink = Node.create({
  name: "pageLink",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return {
      pageId: { default: null },
      title: { default: null },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-type="page"]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "span",
      mergeAttributes(HTMLAttributes, { "data-type": "page" }),
      String(HTMLAttributes.title ?? ""),
    ];
  },
});

export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
  }),
  Highlight.configure({ multicolor: true }),
  Placeholder.configure({ placeholder: "Write something…" }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Image.configure({ inline: false, allowBase64: false }),
  Mention,
  IssueReference,
  PageLink,
  Callout,
  Toggle,
  Attachment,
  UnsupportedMacro,
  TableKit.configure({ table: { resizable: false } }),
];
