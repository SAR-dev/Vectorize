"use client";

import { docFromText, editorExtensions, type JSONContent } from "@app/editor";
import type { Editor } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import {
  Bold,
  Code,
  Highlighter,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  Paperclip,
  Quote,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import "./rich-editor.css";

export function RichEditor({
  initialContent,
  placeholder,
  editable = true,
  uploadTarget,
  onChange,
  onBlur,
  onSubmit,
}: {
  initialContent?: JSONContent | null;
  placeholder?: string;
  editable?: boolean;
  uploadTarget?: { issueId?: string; pageId?: string };
  onChange?: (doc: JSONContent, text: string) => void;
  onBlur?: (doc: JSONContent, text: string) => void;
  onSubmit?: (doc: JSONContent, text: string) => void;
}) {
  const common = useTranslations("common");
  const editorRef = useRef<Editor | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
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

  useEffect(() => {
    if (!editor || !initialContent || editor.isFocused) {
      return;
    }

    const current = JSON.stringify(editor.getJSON());
    const next = JSON.stringify(initialContent);
    if (current !== next) {
      editor.commands.setContent(initialContent, { emitUpdate: false });
    }
  }, [editor, initialContent]);

  async function uploadFile(file: File, kind: "image" | "file") {
    if (!uploadTarget || uploading) {
      return;
    }

    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    if (uploadTarget.pageId) {
      body.append("pageId", uploadTarget.pageId);
    } else if (uploadTarget.issueId) {
      body.append("issueId", uploadTarget.issueId);
    }

    try {
      const response = await fetch("/api/files/upload", { method: "POST", body });
      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const attachment = (await response.json()) as {
        id: string;
        filename: string;
        mime: string;
      };
      const current = editorRef.current;
      if (!current) {
        return;
      }

      if (kind === "image" && attachment.mime.startsWith("image/")) {
        current
          .chain()
          .focus()
          .setImage({ src: `/api/files/${attachment.id}`, alt: attachment.filename })
          .run();
      } else {
        current
          .chain()
          .focus()
          .insertContent({
            type: "attachment",
            attrs: { id: attachment.id, filename: attachment.filename },
          })
          .run();
      }
    } finally {
      setUploading(false);
    }
  }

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
            <Bold className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            aria-label="Italic"
            className={editor.isActive("italic") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            type="button"
          >
            <Italic className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            aria-label="Highlight"
            className={editor.isActive("highlight") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleHighlight().run()}
            type="button"
          >
            <Highlighter className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            aria-label="Bullet list"
            className={editor.isActive("bulletList") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            type="button"
          >
            <List className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            aria-label="Ordered list"
            className={editor.isActive("orderedList") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            type="button"
          >
            <ListOrdered className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            aria-label="Blockquote"
            className={editor.isActive("blockquote") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            type="button"
          >
            <Quote className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            aria-label="Code block"
            className={editor.isActive("codeBlock") ? "is-active" : ""}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            type="button"
          >
            <Code className="size-4 shrink-0" aria-hidden="true" />
          </button>
          {uploadTarget ? (
            <>
              <button
                aria-label="Insert image"
                disabled={uploading}
                onClick={() => imageInputRef.current?.click()}
                type="button"
              >
                <ImageIcon className="size-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                aria-label="Attach file"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                type="button"
              >
                <Paperclip className="size-4 shrink-0" aria-hidden="true" />
              </button>
              <input
                accept="image/*"
                aria-label="Image upload"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void uploadFile(file, "image");
                    event.target.value = "";
                  }
                }}
                ref={imageInputRef}
                type="file"
              />
              <input
                aria-label="File upload"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void uploadFile(file, "file");
                    event.target.value = "";
                  }
                }}
                ref={fileInputRef}
                type="file"
              />
            </>
          ) : null}
        </div>
      ) : null}
      <EditorContent editor={editor} />
    </div>
  );
}
