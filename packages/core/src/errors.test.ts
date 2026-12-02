import { describe, expect, it } from "vitest";
import { AppError, isAppError } from "./errors";

describe("AppError", () => {
  it("maps codes to HTTP statuses", () => {
    const error = new AppError("CONFLICT", "Version mismatch", { reason: "CONFLICT" });
    expect(error.status).toBe(409);
    expect(error.toJSON()).toEqual({
      code: "CONFLICT",
      message: "Version mismatch",
      reason: "CONFLICT",
    });
  });

  it("recognises its own instances", () => {
    expect(isAppError(new AppError("NOT_FOUND", "Missing"))).toBe(true);
    expect(isAppError(new Error("Missing"))).toBe(false);
  });
});
