import { getIssueDetail, listProjectStatuses, transitionIssueInProject } from "@app/core";
import { z } from "zod";
import { authenticateApi } from "@/server/api-auth";
import { findStatusByName } from "@/server/api-resources";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

const transitionSchema = z
  .object({
    status: z.string().min(1).max(80).optional(),
    statusId: z.string().uuid().optional(),
    comment: z.string().max(10_000).optional(),
  })
  .refine((value) => Boolean(value.status || value.statusId), "status or statusId is required");

export async function POST(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request, { limit: 60, write: true });
  if ("response" in auth) {
    return auth.response;
  }

  const { key } = await context.params;
  try {
    const parsed = transitionSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return apiError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid request body",
        400,
        { reason: "VALIDATION", headers: auth.headers },
      );
    }

    const db = getDb();
    const issue = await getIssueDetail(db, {
      issueKey: key,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const statuses = await listProjectStatuses(db, issue.project.id);
    const target = parsed.data.statusId
      ? statuses.find((status) => status.id === parsed.data.statusId)
      : findStatusByName(statuses, parsed.data.status ?? "");
    if (!target) {
      return apiError("BAD_REQUEST", "Status not found", 400, {
        reason: "STATUS_NOT_FOUND",
        headers: auth.headers,
      });
    }

    const result = await db.transaction((tx) =>
      transitionIssueInProject(tx, {
        issueId: issue.id,
        toStatusId: target.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
        hasComment: Boolean(parsed.data.comment),
      }),
    );

    return apiJson(
      {
        status: {
          id: target.id,
          name: target.name,
          category: target.category,
        },
        resolvedAt: result.resolvedAt?.toISOString() ?? null,
        version: result.version,
      },
      { headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
