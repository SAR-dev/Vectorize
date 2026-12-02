import {
  assertCan,
  createAttachment,
  getIssueDetail,
  getPage,
  resolveProjectContext,
} from "@app/core";
import { fileTypeFromBuffer } from "file-type";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { sha256, storeBuffer } from "@/server/files";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const auth = await getSessionAuth();

  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const issueId = String(form.get("issueId") ?? "");
  const pageId = String(form.get("pageId") ?? "");

  if (!(file instanceof File) || Boolean(issueId) === Boolean(pageId)) {
    return NextResponse.json(
      { error: "A file and exactly one of issueId or pageId are required" },
      { status: 400 },
    );
  }

  const env = getEnv();
  const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;

  if (file.size === 0 || file.size > maxBytes) {
    return NextResponse.json(
      { error: `File must be between 1 byte and ${env.MAX_UPLOAD_MB} MB` },
      { status: 400 },
    );
  }

  const db = getDb();

  if (pageId) {
    const page = await getPage(db, {
      pageId,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    assertCan(page.access.access, "edit_content");
  } else {
    const detail = await getIssueDetail(db, {
      issueId,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const project = await resolveProjectContext(db, {
      projectId: detail.project.id,
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    if (!project) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    assertCan(project.access, "edit_content");
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  const detected = await fileTypeFromBuffer(buffer);
  const mime =
    detected?.mime ??
    (file.type && file.type !== "application/octet-stream"
      ? file.type
      : "application/octet-stream");
  const storageKey = await storeBuffer(buffer);
  const attachment = await db.transaction((tx) =>
    createAttachment(tx, {
      issueId: issueId || null,
      pageId: pageId || null,
      uploaderId: auth.user.id,
      filename: file.name,
      mime,
      size: buffer.byteLength,
      storageKey,
      sha256: sha256(buffer),
    }),
  );

  return NextResponse.json({
    id: attachment.id,
    filename: attachment.filename,
    mime: attachment.mime,
    size: attachment.size,
  });
}
