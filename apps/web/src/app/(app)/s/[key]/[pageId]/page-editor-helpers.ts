import type { JSONContent } from "@app/editor";

export const IDLE_SNAPSHOT_MS = 5 * 60 * 1000;

export type PageData = {
  id: string;
  spaceId: string;
  parentId: string | null;
  title: string;
  body: Record<string, unknown>;
  bodyText: string;
  rank: string;
  version: number;
  isTemplate: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type TreeRow = {
  id: string;
  parentId: string | null;
  title: string;
};

export type AncestorRow = {
  id: string;
  title: string;
};

export type VersionRow = {
  id: string;
  version: number;
  title: string;
  body: Record<string, unknown>;
  createdAt: string;
  authorId: string | null;
};

export type Heading = {
  key: string;
  level: number;
  text: string;
};

function nodeText(node: JSONContent): string {
  const own = typeof node.text === "string" ? node.text : "";
  return `${own}${(node.content ?? []).map(nodeText).join("")}`;
}

export function collectHeadings(doc: JSONContent | null): Heading[] {
  const headings: Heading[] = [];

  function visit(node: JSONContent) {
    if (node.type === "heading") {
      const text = nodeText(node).trim();
      if (text) {
        headings.push({
          key: `heading-${headings.length}`,
          level: Number(node.attrs?.level ?? 1),
          text,
        });
      }
      return;
    }

    for (const child of node.content ?? []) {
      visit(child);
    }
  }

  if (doc) {
    visit(doc);
  }

  return headings;
}

export type BacklinkRow = {
  id: string;
  title: string;
  spaceKey: string;
  spaceName: string;
};

export type AttachmentRow = {
  id: string;
  filename: string;
  mime: string;
  size: number;
};

export type CommentRow = {
  id: string;
  parentCommentId: string | null;
  authorId: string | null;
  authorName: string | null;
  authorEmail: string | null;
  bodyText: string;
  resolvedAt: string | null;
  createdAt: string;
  canDelete: boolean;
  canResolve: boolean;
};

export function authorName(comment: CommentRow, unknown: string): string {
  return comment.authorName ?? comment.authorEmail ?? unknown;
}

export function relativeTime(iso: string, locale: string): string {
  const diffSeconds = Math.round((new Date(iso).getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(diffSeconds);

  if (abs < 60) {
    return rtf.format(Math.trunc(diffSeconds), "second");
  }
  if (abs < 3600) {
    return rtf.format(Math.trunc(diffSeconds / 60), "minute");
  }
  if (abs < 86400) {
    return rtf.format(Math.trunc(diffSeconds / 3600), "hour");
  }
  if (abs < 86400 * 30) {
    return rtf.format(Math.trunc(diffSeconds / 86400), "day");
  }

  return new Date(iso).toLocaleDateString(locale);
}
