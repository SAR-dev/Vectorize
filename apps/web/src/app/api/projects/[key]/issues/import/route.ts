import { getProjectByKey, importIssuesCsv, isAppError } from "@app/core";
import { NextResponse } from "next/server";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

const MAX_CSV_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await getSessionAuth();
  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await context.params;
  const db = getDb();
  const project = await getProjectByKey(db, key);
  if (!project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_CSV_BYTES) {
    return NextResponse.json({ error: "Choose a CSV file up to 5 MB" }, { status: 400 });
  }

  try {
    const csv = await file.text();
    const result = await db.transaction((tx) =>
      importIssuesCsv(tx, {
        projectId: project.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
        csv,
      }),
    );
    return NextResponse.json(result);
  } catch (error) {
    if (isAppError(error)) {
      return NextResponse.json(
        { error: error.message, reason: error.reason },
        { status: error.code === "NOT_FOUND" ? 404 : 400 },
      );
    }
    throw error;
  }
}
