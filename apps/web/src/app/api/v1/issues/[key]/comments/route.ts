import { createComment, getIssueDetail, listComments } from "@app/core";
import { z } from "zod";
import { authenticateApi } from "@/server/api-auth";
import { readIdempotentResponse, storeIdempotentResponse } from "@/server/api-idempotency";
import { apiError, apiException, apiJson } from "@/server/api-response";
import { getDb } from "@/server/db";

export const dynamic = "force-dynamic";

const commentSchema = z.object({
  body: z.string().trim().min(1).max(10_000),
  parentCommentId: z.string().uuid().nullable().optional(),
});

export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request);
  if ("response" in auth) {
    return auth.response;
  }

  const { key } = await context.params;
  try {
    const db = getDb();
    const issue = await getIssueDetail(db, {
      issueKey: key,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    const comments = await listComments(db, {
      issueId: issue.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    return apiJson(
      {
        comments: comments.map((comment) => ({
          id: comment.id,
          parentCommentId: comment.parentCommentId,
          author: {
            id: comment.authorId,
            name: comment.authorName,
            email: comment.authorEmail,
          },
          body: comment.bodyText,
          createdAt: comment.createdAt.toISOString(),
          updatedAt: comment.updatedAt.toISOString(),
          deletedAt: comment.deletedAt?.toISOString() ?? null,
        })),
      },
      { headers: auth.headers },
    );
  } catch (error) {
    return apiException(error, auth.headers);
  }
}

export async function POST(request: Request, context: { params: Promise<{ key: string }> }) {
  const auth = await authenticateApi(request, { limit: 60, write: true });
  if ("response" in auth) {
    return auth.response;
  }

  const { key } = await context.params;
  try {
    const replay = await readIdempotentResponse(request, auth.user.id);
    if (replay) {
      return apiJson(replay.body, {
        status: replay.status,
        headers: { ...auth.headers, "idempotent-replayed": "true" },
      });
    }

    const parsed = commentSchema.safeParse(await request.json().catch(() => null));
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
    const comment = await db.transaction((tx) =>
      createComment(tx, {
        issueId: issue.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
        bodyText: parsed.data.body,
        parentCommentId: parsed.data.parentCommentId,
      }),
    );

    const bodyOut = {
      comment: {
        id: comment.id,
        parentCommentId: comment.parentCommentId,
        body: comment.bodyText,
        createdAt: comment.createdAt.toISOString(),
      },
    };
    await storeIdempotentResponse(request, auth.user.id, { status: 201, body: bodyOut });
    return apiJson(bodyOut, { status: 201, headers: auth.headers });
  } catch (error) {
    return apiException(error, auth.headers);
  }
}
