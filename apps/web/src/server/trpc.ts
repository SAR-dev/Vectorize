import { type AppErrorCode, isAppError } from "@app/core";
import { initTRPC, TRPCError } from "@trpc/server";
import type { Context } from "./context";

const codeMap: Record<AppErrorCode, TRPCError["code"]> = {
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  RATE_LIMITED: "TOO_MANY_REQUESTS",
  INTERNAL: "INTERNAL_SERVER_ERROR",
};

const t = initTRPC.context<Context>().create();

function causeOf(error: unknown): unknown {
  return typeof error === "object" && error !== null && "cause" in error
    ? (error as { cause?: unknown }).cause
    : undefined;
}

function toTRPCError(error: unknown): unknown {
  // tRPC may wrap a thrown AppError in an INTERNAL_SERVER_ERROR TRPCError at a procedure boundary.
  // Preserve the original code and message instead of leaking a generic 500.
  const appError = isAppError(error) ? error : isAppError(causeOf(error)) ? causeOf(error) : null;

  if (!isAppError(appError)) {
    return error;
  }

  return new TRPCError({
    code: codeMap[appError.code],
    message: appError.message,
    cause: appError,
  });
}

const appErrorMiddleware = t.middleware(async ({ next }) => {
  try {
    const result = await next();

    if (!result.ok) {
      throw toTRPCError(result.error);
    }

    return result;
  } catch (error) {
    throw toTRPCError(error);
  }
});

const requireAuth = t.middleware(({ ctx, next }) => {
  if (!ctx.auth) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in required" });
  }

  return next({ ctx: { auth: ctx.auth } });
});

export const router = t.router;
export const publicProcedure = t.procedure.use(appErrorMiddleware);
export const protectedProcedure = publicProcedure.use(requireAuth);
export const createCallerFactory = t.createCallerFactory;
