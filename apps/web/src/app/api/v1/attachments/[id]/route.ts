import {
  assertCan,
  getAttachment,
  getIssueDetail,
  resolveProjectContext,
  softDeleteAttachment,
} from "@app/core";
import { NextResponse } from "next/server";
import { authenticateApi } from "@/server/api-auth";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";
import { contentDisposition, readStoredBuffer } from "@/server/files";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authenticateApi(request);
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  try {
    const db = getDb();
    const attachment = await getAttachment(db, id);
    if (!attachment || !attachment.issueId) {
      return apiError("NOT_FOUND", "Attachment not found", 404, {
        headers: auth.headers,
      });
    }
    await getIssueDetail(db, {
      issueId: attachment.issueId,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    const buffer = await readStoredBuffer(attachment.storageKey);
    const payload = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength,
    ) as ArrayBuffer;
    return new NextResponse(payload, {
      headers: {
        ...auth.headers,
        "content-type": attachment.mime,
        "content-disposition": contentDisposition(attachment.filename, attachment.mime),
        "content-length": String(buffer.byteLength),
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
        "content-security-policy": "sandbox",
      },
    });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authenticateApi(request, { limit: 30, write: true });
  if ("response" in auth) return auth.response;

  const { id } = await context.params;
  try {
    const db = getDb();
    const attachment = await getAttachment(db, id);
    if (!attachment || !attachment.issueId) {
      return apiError("NOT_FOUND", "Attachment not found", 404, { headers: auth.headers });
    }
    const issue = await getIssueDetail(db, {
      issueId: attachment.issueId,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const project = await resolveProjectContext(db, {
      projectId: issue.project.id,
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    if (!project) {
      return apiError("NOT_FOUND", "Project not found", 404, { headers: auth.headers });
    }
    assertCan(project.access, "edit_content");
    await db.transaction((tx) => softDeleteAttachment(tx, id));
    return apiJson({ deleted: true }, { headers: auth.headers });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
