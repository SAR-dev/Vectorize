import {
  can,
  getSpaceByKey,
  listAttachmentsForPages,
  listSpaceExportPages,
  resolveSpaceContext,
} from "@app/core";
import { type JSONContent, toMarkdown } from "@app/editor";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { contentDisposition, readStoredBuffer } from "@/server/files";
import { getSessionAuth } from "@/server/session";
import { createZip, type ZipEntry } from "@/server/zip";

export const dynamic = "force-dynamic";

type RouteProps = {
  params: Promise<{ key: string }>;
};

function safeName(value: string, fallback: string): string {
  const cleaned = value
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  return cleaned || fallback;
}

export async function GET(_request: Request, { params }: RouteProps) {
  const auth = await getSessionAuth();

  if (!auth) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { key } = await params;
  const db = getDb();
  const space = await getSpaceByKey(db, key);

  if (!space) {
    return new NextResponse("Not found", { status: 404 });
  }

  const context = await resolveSpaceContext(db, {
    spaceId: space.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });

  if (!context || !can(context.access, "view")) {
    return new NextResponse("Not found", { status: 404 });
  }

  const pages = await listSpaceExportPages(db, {
    spaceId: space.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  const attachments = await listAttachmentsForPages(
    db,
    pages.map((page) => page.id),
  );

  const entries: ZipEntry[] = [];
  const manifestPages: Array<{
    id: string;
    title: string;
    parentId: string | null;
    file: string;
  }> = [];
  const usedNames = new Set<string>();

  for (const page of pages) {
    const base = safeName(page.title, "page");
    let filename = `pages/${base}-${page.id.slice(0, 8)}.md`;
    let suffix = 1;
    while (usedNames.has(filename)) {
      suffix += 1;
      filename = `pages/${base}-${page.id.slice(0, 8)}-${suffix}.md`;
    }
    usedNames.add(filename);

    const markdown = `# ${page.title}\n\n${toMarkdown(page.body as JSONContent)}`.trimEnd();
    entries.push({
      name: filename,
      data: new TextEncoder().encode(`${markdown}\n`),
    });
    manifestPages.push({
      id: page.id,
      title: page.title,
      parentId: page.parentId,
      file: filename,
    });
  }

  const manifestAttachments: Array<{
    id: string;
    pageId: string | null;
    filename: string;
    mime: string;
    size: number;
    file: string;
  }> = [];

  for (const attachment of attachments) {
    let data: Uint8Array;
    try {
      data = await readStoredBuffer(attachment.storageKey);
    } catch {
      continue;
    }

    const base = safeName(attachment.filename, "attachment");
    let filename = `attachments/${attachment.id.slice(0, 8)}-${base}`;
    let suffix = 1;
    while (usedNames.has(filename)) {
      suffix += 1;
      filename = `attachments/${attachment.id.slice(0, 8)}-${suffix}-${base}`;
    }
    usedNames.add(filename);

    entries.push({ name: filename, data });
    manifestAttachments.push({
      id: attachment.id,
      pageId: attachment.pageId,
      filename: attachment.filename,
      mime: attachment.mime,
      size: attachment.size,
      file: filename,
    });
  }

  const manifest = {
    space: { key: space.key, name: space.name },
    exportedAt: new Date().toISOString(),
    pages: manifestPages,
    attachments: manifestAttachments,
  };
  entries.unshift({
    name: "manifest.json",
    data: new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`),
  });

  const zip = createZip(entries);

  return new NextResponse(Buffer.from(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": contentDisposition(`${space.key}.zip`, "application/zip"),
      "Content-Length": String(zip.byteLength),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
