import { AppError, isAppError } from "@app/core";
import { NextResponse } from "next/server";

export function apiError(
  code: string,
  message: string,
  status: number,
  options: { reason?: string; headers?: Record<string, string> } = {},
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(options.reason ? { reason: options.reason } : {}),
      },
    },
    { status, headers: options.headers },
  );
}

export function apiJson(
  body: unknown,
  options: { status?: number; headers?: Record<string, string> } = {},
) {
  return NextResponse.json(body, {
    status: options.status ?? 200,
    headers: options.headers,
  });
}

export function apiException(error: unknown, headers: Record<string, string> = {}): NextResponse {
  if (isAppError(error)) {
    return apiError(error.code, error.message, error.status, {
      reason: error.reason,
      headers,
    });
  }

  if (error instanceof Error) {
    console.error("[api] unexpected error", error);
  }
  return apiError("INTERNAL", "Internal server error", 500, { headers });
}

export function requireObject(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new AppError("BAD_REQUEST", "Request body must be a JSON object");
  }
  return value as Record<string, unknown>;
}
