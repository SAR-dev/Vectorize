import {
  assertCan,
  createAttachment,
  getIssueDetail,
  listAttachments,
  resolveProjectContext,
} from "@app/core";
import { fileTypeFromBuffer } from "file-type";
import { authenticateApi } from "@/server/api-auth";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";
import { getEnv } from "@/server/env";
import { sha256, storeBuffer } from "@/server/files";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request);
  if ("response" in auth) return auth.response;

  const { key } = await context.params;
  try {
    const db = getDb();
    const issue = await getIssueDetail(db, {
      issueKey: key,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const attachments = await listAttachments(db, issue.id);
    return apiJson(
      {
        attachments: attachments.map((attachment) => ({
          id: attachment.id,
          filename: attachment.filename,
          mime: attachment.mime,
          size: attachment.size,
          createdAt: attachment.createdAt.toISOString(),
          url: `${new URL(request.url).origin}/api/v1/attachments/${attachment.id}`,
        })),
      },
      { headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}

export async function POST(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request, { limit: 30, write: true });
  if ("response" in auth) return auth.response;

  const { key } = await context.params;
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return apiError("BAD_REQUEST", "A file is required", 400, {
        headers: auth.headers,
      });
    }

    const env = getEnv();
    const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;
    if (file.size === 0 || file.size > maxBytes) {
      return apiError(
        "BAD_REQUEST",
        `File must be between 1 byte and ${env.MAX_UPLOAD_MB} MB`,
        400,
        { headers: auth.headers },
      );
    }

    const db = getDb();
    const issue = await getIssueDetail(db, {
      issueKey: key,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const project = await resolveProjectContext(db, {
      projectId: issue.project.id,
      userId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    if (!project) {
      return apiError("NOT_FOUND", "Project not found", 404, {
        headers: auth.headers,
      });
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
        issueId: issue.id,
        uploaderId: auth.user.id,
        filename: file.name,
        mime,
        size: buffer.byteLength,
        storageKey,
        sha256: sha256(buffer),
      }),
    );

    return apiJson(
      {
        attachment: {
          id: attachment.id,
          filename: attachment.filename,
          mime: attachment.mime,
          size: attachment.size,
          createdAt: attachment.createdAt.toISOString(),
          url: `${new URL(request.url).origin}/api/v1/attachments/${attachment.id}`,
        },
      },
      { status: 201, headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
