import { bulkUpdateIssues, getIssueDetail, listProjectStatuses } from "@app/core";
import { z } from "zod";
import { authenticateApi } from "@/server/api-auth";
import { findStatusByName, resolveAssigneeByEmail } from "@/server/api-resources";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

const priority = z.enum(["lowest", "low", "medium", "high", "highest"]);

const bulkSchema = z
  .object({
    issues: z.array(z.string().min(3).max(40)).min(1).max(200),
    status: z.string().min(1).max(80).optional(),
    statusId: z.string().uuid().optional(),
    assignee: z.string().email().nullable().optional(),
    priority: priority.optional(),
    sprintId: z.string().uuid().nullable().optional(),
    delete: z.boolean().optional(),
  })
  .refine(
    (value) =>
      Boolean(
        value.status ||
          value.statusId ||
          value.assignee !== undefined ||
          value.priority ||
          value.sprintId !== undefined ||
          value.delete,
      ),
    "Choose a bulk action",
  );

export async function POST(request: Request) {
  const auth = await authenticateApi(request, { limit: 30, write: true });
  if ("response" in auth) return auth.response;

  try {
    const parsed = bulkSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return apiError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid request body",
        400,
        { reason: "VALIDATION", headers: auth.headers },
      );
    }

    const db = getDb();
    const details: Array<Awaited<ReturnType<typeof getIssueDetail>>> = [];
    for (const key of [...new Set(parsed.data.issues)]) {
      details.push(
        await getIssueDetail(db, {
          issueKey: key,
          actorId: auth.user.id,
          instanceAdmin: auth.user.isAdmin,
        }),
      );
    }
    const first = details[0];
    if (!first) {
      return apiError("BAD_REQUEST", "Choose at least one issue", 400, {
        headers: auth.headers,
      });
    }
    if (details.some((detail) => detail.project.id !== first.project.id)) {
      return apiError("BAD_REQUEST", "Bulk actions must stay within one project", 400, {
        headers: auth.headers,
      });
    }

    let statusId = parsed.data.statusId;
    if (!statusId && parsed.data.status) {
      const statuses = await listProjectStatuses(db, first.project.id);
      const status = findStatusByName(statuses, parsed.data.status);
      if (!status) {
        return apiError("BAD_REQUEST", "Status not found", 400, {
          reason: "STATUS_NOT_FOUND",
          headers: auth.headers,
        });
      }
      statusId = status.id;
    }

    const assigneeId =
      parsed.data.assignee === undefined
        ? undefined
        : await resolveAssigneeByEmail(db, first.project.id, parsed.data.assignee);

    const result = await db.transaction((tx) =>
      bulkUpdateIssues(tx, {
        issueIds: details.map((detail) => detail.id),
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
        statusId,
        assigneeId,
        priority: parsed.data.priority,
        sprintId: parsed.data.sprintId,
        delete: parsed.data.delete,
      }),
    );

    return apiJson({ updated: result.updated }, { headers: auth.headers });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
