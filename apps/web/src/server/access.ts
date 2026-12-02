import { type Action, AppError, assertCan, resolveProjectContext } from "@app/core";
import type { Context } from "./context";

export async function requireProjectAccess(ctx: Context, projectId: string, action: Action) {
  if (!ctx.auth) {
    throw new AppError("UNAUTHORIZED", "Sign in required");
  }

  const project = await resolveProjectContext(ctx.db, {
    projectId,
    userId: ctx.auth.user.id,
    instanceAdmin: ctx.auth.user.isAdmin,
  });

  if (!project) {
    throw new AppError("NOT_FOUND", "Project not found");
  }

  assertCan(project.access, action);
  return project;
}

export function requireProjectView(ctx: Context, projectId: string) {
  return requireProjectAccess(ctx, projectId, "view");
}
