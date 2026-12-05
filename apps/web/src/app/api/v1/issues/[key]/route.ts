import { getIssueDetail, updateIssue } from "@app/core";
import { docFromText } from "@app/editor";
import { z } from "zod";
import { authenticateApi } from "@/server/api-auth";
import {
  resolveAssigneeByEmail,
  resolveFieldValues,
  resolveLabelsByName,
  resolveSecurityLevelByName,
} from "@/server/api-resources";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { serializeIssueDetail } from "@/server/api-serialize";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

const priority = z.enum(["lowest", "low", "medium", "high", "highest"]);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const patchSchema = z.object({
  summary: z.string().trim().min(1).max(255).optional(),
  description: z.string().max(100_000).nullable().optional(),
  priority: priority.optional(),
  assignee: z.string().email().nullable().optional(),
  estimate: z.union([z.string(), z.number()]).nullable().optional(),
  remainingEstimate: z.union([z.string(), z.number()]).nullable().optional(),
  startDate: isoDate.nullable().optional(),
  dueDate: isoDate.nullable().optional(),
  labels: z.array(z.string().min(1).max(40)).max(20).optional(),
  fields: z.record(z.string(), z.unknown()).optional(),
  securityLevel: z.string().min(1).max(80).nullable().optional(),
  version: z.number().int().positive().optional(),
});

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request);
  if ("response" in auth) {
    return auth.response;
  }

  const { key } = await context.params;
  try {
    const detail = await getIssueDetail(getDb(), {
      issueKey: key,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const origin = new URL(request.url).origin;
    return apiJson({ issue: serializeIssueDetail(detail, origin) }, { headers: auth.headers });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request, { limit: 90, write: true });
  if ("response" in auth) {
    return auth.response;
  }

  const { key } = await context.params;
  try {
    const parsed = patchSchema.safeParse(await request.json().catch(() => null));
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
    const current = await getIssueDetail(db, {
      issueKey: key,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });

    const [assigneeId, labelIds, fieldValues, securityLevelId] = await Promise.all([
      body.assignee === undefined
        ? Promise.resolve(undefined)
        : resolveAssigneeByEmail(db, current.project.id, body.assignee),
      resolveLabelsByName(db, current.project.id, body.labels),
      resolveFieldValues(db, current.project.id, body.fields),
      body.securityLevel === undefined
        ? Promise.resolve(undefined)
        : resolveSecurityLevelByName(
            db,
            {
              projectId: current.project.id,
              actorId: auth.user.id,
              instanceAdmin: auth.user.isAdmin,
            },
            body.securityLevel,
          ),
    ]);

    const description =
      body.description === undefined ? undefined : (body.description ?? "").trim();

    await db.transaction((tx) =>
      updateIssue(tx, {
        issueId: current.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
        version: body.version ?? current.version,
        title: body.summary,
        body: description === undefined ? undefined : description ? docFromText(description) : null,
        bodyText: description,
        priority: body.priority,
        assigneeId,
        estimate: body.estimate,
        remainingEstimate: body.remainingEstimate,
        startDate: body.startDate,
        dueDate: body.dueDate,
        labelIds,
        fieldValues,
        securityLevelId,
      }),
    );

    const detail = await getIssueDetail(db, {
      issueId: current.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const origin = new URL(request.url).origin;
    return apiJson({ issue: serializeIssueDetail(detail, origin) }, { headers: auth.headers });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
