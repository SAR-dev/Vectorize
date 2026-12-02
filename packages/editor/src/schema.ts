import { mergeAttributes, Node } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import StarterKit from "@tiptap/starter-kit";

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
];
