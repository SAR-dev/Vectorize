import { AppError, getProjectByKey, listIssues } from "@app/core";
import { NextResponse } from "next/server";
import { getApiTokenUser } from "@/server/api-auth";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getApiTokenUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const projectKey = url.searchParams.get("project");
  if (!projectKey) {
    return NextResponse.json({ error: "project is required" }, { status: 400 });
  }

  const db = getDb();
  const project = await getProjectByKey(db, projectKey);
  if (!project) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const result = await listIssues(db, {
      projectId: project.id,
      actorId: user.id,
      instanceAdmin: user.isAdmin,
      query: url.searchParams.get("q") ?? undefined,
      limit: Math.min(Number(url.searchParams.get("limit") ?? "50") || 50, 100),
    });

    return NextResponse.json({
      issues: result.items.map((issue) => ({
        id: issue.id,
        key: issue.key,
        summary: issue.title,
        type: issue.type,
        status: issue.status.name,
        statusCategory: issue.status.category,
        assignee: issue.assignee,
        priority: issue.priority,
        estimate: issue.estimate,
        dueDate: issue.dueDate,
        updatedAt: issue.updatedAt.toISOString(),
        url: `${url.origin}/browse/${issue.key}`,
      })),
      nextCursor: result.nextCursor,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.code === "BAD_REQUEST" ? 400 : 404 },
      );
    }
    throw error;
  }
}
