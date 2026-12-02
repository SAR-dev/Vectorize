import { getAttachment, getIssueDetail, getPage } from "@app/core";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { contentDisposition, readStoredBuffer } from "@/server/files";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

type RouteProps = {
  params: Promise<{ id: string }>;
};

function parseRange(value: string | null, size: number) {
  if (!value) {
    return null;
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match) {
    return null;
  }

  const start = match[1] ? Number(match[1]) : 0;
  const end = match[2] ? Number(match[2]) : size - 1;

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    start >= size
  ) {
    return null;
  }

  return { start, end: Math.min(end, size - 1) };
}

export async function GET(request: Request, { params }: RouteProps) {
  const auth = await getSessionAuth();

  if (!auth) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { id } = await params;
  const db = getDb();
  const attachment = await getAttachment(db, id);

  if (!attachment || Boolean(attachment.issueId) === Boolean(attachment.pageId)) {
    return new NextResponse("Not found", { status: 404 });
  }

  if (attachment.pageId) {
    await getPage(db, {
      pageId: attachment.pageId,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
  } else if (attachment.issueId) {
    await getIssueDetail(db, {
      issueId: attachment.issueId,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
  }

  const buffer = await readStoredBuffer(attachment.storageKey);
  const range = parseRange(request.headers.get("range"), buffer.byteLength);
  const body = range ? buffer.slice(range.start, range.end + 1) : buffer;
  const headers = new Headers({
    "Content-Type": attachment.mime,
    "Content-Disposition": contentDisposition(attachment.filename, attachment.mime),
    "Content-Length": String(body.byteLength),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox",
    "Accept-Ranges": "bytes",
  });

  if (range) {
    headers.set("Content-Range", `bytes ${range.start}-${range.end}/${buffer.byteLength}`);
  }

  const payload = body.buffer.slice(
    body.byteOffset,
    body.byteOffset + body.byteLength,
  ) as ArrayBuffer;

  return new NextResponse(payload, { status: range ? 206 : 200, headers });
}
