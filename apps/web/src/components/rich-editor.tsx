"use client";

import { docFromText, editorExtensions, type JSONContent } from "@app/editor";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import { Bold, Code, Highlighter, Italic, List, ListOrdered, Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef } from "react";

export function RichEditor({
  initialContent,
  placeholder,
  editable = true,
  onChange,
  onBlur,
  onSubmit,
}: {
  initialContent?: JSONContent | null;
  placeholder?: string;
  editable?: boolean;
  onChange?: (doc: JSONContent, text: string) => void;
  onBlur?: (doc: JSONContent, text: string) => void;
  onSubmit?: (doc: JSONContent, text: string) => void;
}) {
  const common = useTranslations("common");
  const editorRef = useRef<Editor | null>(null);
  const editor = useEditor({
    extensions: editorExtensions,
    content: initialContent ?? docFromText(""),
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "rich-editor-content",
        "aria-label": placeholder ?? common("save"),
      },
      handleKeyDown(_view, event) {
        if (!event.isComposing && (event.metaKey || event.ctrlKey) && event.key === "Enter") {
          const current = editorRef.current;
          if (current) {
            onSubmit?.(current.getJSON(), current.getText());
          }
          return true;
        }

        return false;
      },
    },
    onCreate({ editor: current }) {
      editorRef.current = current;
    },
    onDestroy() {
      editorRef.current = null;
    },
    onUpdate({ editor: current }) {
      onChange?.(current.getJSON(), current.getText());
    },
    onBlur({ editor: current }) {
      onBlur?.(current.getJSON(), current.getText());
    },
  });

  if (!editor) {
    return <div className="rich-editor-loading" />;
  }

  return (
    <div className="rich-editor">
      {editable ? (
        <div className="rich-editor-toolbar">
          <button
            aria-label="Bold"
            className={editor.isActive("bold") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleBold().run()}
            type="button"
          >
            <Bold className="nav-icon" aria-hidden="true" />
          </button>
          <button
            aria-label="Italic"
            className={editor.isActive("italic") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            type="button"
          >
            <Italic className="nav-icon" aria-hidden="true" />
          </button>
          <button
            aria-label="Highlight"
            className={editor.isActive("highlight") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            type="button"
          >
            <Highlighter className="nav-icon" aria-hidden="true" />
          </button>
          <button
            aria-label="Bullet list"
            className={editor.isActive("bulletList") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            type="button"
          >
            <List className="nav-icon" aria-hidden="true" />
          </button>
          <button
            aria-label="Ordered list"
            className={editor.isActive("orderedList") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            type="button"
          >
            <ListOrdered className="nav-icon" aria-hidden="true" />
          </button>
          <button
            aria-label="Blockquote"
            className={editor.isActive("blockquote") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            type="button"
          >
            <Quote className="nav-icon" aria-hidden="true" />
          </button>
          <button
            aria-label="Code block"
            className={editor.isActive("codeBlock") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            type="button"
          >
            <Code className="nav-icon" aria-hidden="true" />
          </button>
        </div>
      ) : null}
      <EditorContent editor={editor} />
    </div>
  );
}
