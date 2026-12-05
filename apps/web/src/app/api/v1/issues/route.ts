import {
  createIssue,
  getIssueDetail,
  getProjectByKey,
  listIssues,
  listProjectIssueTypes,
  listProjectStatuses,
} from "@app/core";
import { docFromText } from "@app/editor";
import { z } from "zod";
import { authenticateApi } from "@/server/api-auth";
import { readIdempotentResponse, storeIdempotentResponse } from "@/server/api-idempotency";
import {
  findIssueType,
  findStatusByName,
  resolveAssigneeByEmail,
  resolveFieldValues,
  resolveLabelsByName,
} from "@/server/api-resources";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { serializeIssueDetail, serializeIssueSummary } from "@/server/api-serialize";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

const priority = z.enum(["lowest", "low", "medium", "high", "highest"]);
const issueType = z.enum(["epic", "story", "task", "bug", "subtask"]);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const createSchema = z.object({
  project: z.string().min(1).max(10),
  summary: z.string().trim().min(1).max(255),
  description: z.string().max(100_000).optional(),
  type: issueType.optional(),
  issueType: z.string().min(1).max(40).optional(),
  priority: priority.optional(),
  status: z.string().min(1).max(80).optional(),
  assignee: z.string().email().nullable().optional(),
  estimate: z.union([z.string(), z.number()]).nullable().optional(),
  startDate: isoDate.nullable().optional(),
  dueDate: isoDate.nullable().optional(),
  parent: z.string().min(3).max(40).nullable().optional(),
  labels: z.array(z.string().min(1).max(40)).max(20).optional(),
  fields: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(request: Request) {
  const auth = await authenticateApi(request);
  if ("response" in auth) {
    return auth.response;
  }

  const url = new URL(request.url);
  const projectKey = url.searchParams.get("project");
  if (!projectKey) {
    return apiError("BAD_REQUEST", "project is required", 400, {
      headers: auth.headers,
    });
  }

  try {
    const db = getDb();
    const project = await getProjectByKey(db, projectKey);
    if (!project) {
      return apiError("NOT_FOUND", "Project not found", 404, {
        headers: auth.headers,
      });
    }

    const result = await listIssues(db, {
      projectId: project.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
      query: url.searchParams.get("q") ?? undefined,
      limit: Math.min(Number(url.searchParams.get("limit") ?? "50") || 50, 100),
    });

    return apiJson(
      {
        issues: result.items.map((issue) => serializeIssueSummary(issue, url.origin)),
        nextCursor: result.nextCursor,
      },
      { headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}

export async function POST(request: Request) {
  const auth = await authenticateApi(request, { limit: 60, write: true });
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const replay = await readIdempotentResponse(request, auth.user.id);
    if (replay) {
      return apiJson(replay.body, {
        status: replay.status,
        headers: { ...auth.headers, "idempotent-replayed": "true" },
      });
    }

    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return apiError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid request body",
        400,
        { reason: "VALIDATION", headers: auth.headers },
      );
    }

    const body = parsed.data;
    const db = getDb();
    const project = await getProjectByKey(db, body.project);
    if (!project) {
      return apiError("NOT_FOUND", "Project not found", 404, {
        headers: auth.headers,
      });
    }

    const [types, statuses] = await Promise.all([
      listProjectIssueTypes(db, project.id),
      listProjectStatuses(db, project.id),
    ]);
    const resolvedType = findIssueType(types, {
      type: body.type,
      issueType: body.issueType,
    });
    if (!resolvedType) {
      return apiError("BAD_REQUEST", "Issue type not found", 400, {
        reason: "ISSUE_TYPE_NOT_FOUND",
        headers: auth.headers,
      });
    }

    const resolvedStatus = body.status ? findStatusByName(statuses, body.status) : undefined;
    if (body.status && !resolvedStatus) {
      return apiError("BAD_REQUEST", "Status not found", 400, {
        reason: "STATUS_NOT_FOUND",
        headers: auth.headers,
      });
    }

    const [assigneeId, labelIds, fieldValues] = await Promise.all([
      resolveAssigneeByEmail(db, project.id, body.assignee),
      resolveLabelsByName(db, project.id, body.labels),
      resolveFieldValues(db, project.id, body.fields),
    ]);

    let parentId: string | null | undefined;
    if (body.parent) {
      const parent = await getIssueDetail(db, {
        issueKey: body.parent,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
      });
      parentId = parent.id;
    }

    const description = body.description?.trim();
    const created = await db.transaction((tx) =>
      createIssue(tx, {
        projectId: project.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
        type: resolvedType.baseType,
        issueTypeId: resolvedType.id,
        title: body.summary,
        body: description ? docFromText(description) : undefined,
        bodyText: description || undefined,
        statusId: resolvedStatus?.id,
        assigneeId,
        priority: body.priority,
        estimate: body.estimate,
        startDate: body.startDate,
        dueDate: body.dueDate,
        parentId,
        labelIds,
        fieldValues,
      }),
    );

    const detail = await getIssueDetail(db, {
      issueId: created.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const origin = new URL(request.url).origin;
    const bodyOut = { issue: serializeIssueDetail(detail, origin) };
    await storeIdempotentResponse(request, auth.user.id, { status: 201, body: bodyOut });
    return apiJson(bodyOut, {
      status: 201,
      headers: { ...auth.headers, location: `${origin}/api/v1/issues/${detail.key}` },
    });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
