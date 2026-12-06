"use client";

import { editorExtensions, type JSONContent } from "@app/editor";
import { generateHTML } from "@tiptap/html";
import DOMPurify from "isomorphic-dompurify";
import { useMemo } from "react";
import "./comment.css";

export function RichContent({
  doc,
  fallback,
}: {
  doc: JSONContent | null | undefined;
  fallback?: string;
}) {
  const html = useMemo(() => {
    if (!doc) {
      return null;
    }

    try {
      return DOMPurify.sanitize(generateHTML(doc, editorExtensions));
    } catch {
      return null;
    }
  }, [doc]);

  if (!html) {
    return <p className="comment-body">{fallback ?? ""}</p>;
  }

  return (
    <div
      className="rich-content comment-body"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: generated from a validated schema and sanitized by DOMPurify.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
