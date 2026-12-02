import { assertCan, createAttachment, getIssueDetail, resolveProjectContext } from "@app/core";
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

  if (!(file instanceof File) || !issueId) {
    return NextResponse.json({ error: "A file and issueId are required" }, { status: 400 });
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
      issueId,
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
