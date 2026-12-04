import { getIssueDetail } from "@app/core";
import { NextResponse } from "next/server";
import { getApiTokenUser } from "@/server/api-auth";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const user = await getApiTokenUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await context.params;
  try {
    const detail = await getIssueDetail(getDb(), {
      issueKey: key,
      actorId: user.id,
      instanceAdmin: user.isAdmin,
    });
    return NextResponse.json({
      issue: {
        id: detail.id,
        key: detail.key,
        summary: detail.title,
        description: detail.bodyText,
        type: detail.issueType,
        status: detail.status,
        assignee: detail.assignee,
        reporter: detail.reporter,
        priority: detail.priority,
        estimate: detail.estimate,
        startDate: detail.startDate,
        dueDate: detail.dueDate,
        labels: detail.labels,
        securityLevel: detail.securityLevel,
        fieldValues: detail.fieldValues.map((entry) => ({
          key: entry.field.key,
          name: entry.field.name,
          type: entry.field.type,
          value: entry.value,
        })),
        createdAt: detail.createdAt.toISOString(),
        updatedAt: detail.updatedAt.toISOString(),
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
