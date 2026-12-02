import { describe, expect, it } from "vitest";
import { assertCan, can, type ResourceContext } from "./authz";
import { AppError } from "./errors";

function project(overrides: Partial<ResourceContext> = {}): ResourceContext {
  return {
    kind: "project",
    exists: true,
    archived: false,
    defaultRole: null,
    membershipRole: null,
    instanceAdmin: false,
    ...overrides,
  };
}

describe("effectiveRole", () => {
  it("uses the higher of membership and default role", () => {
    const resource = project({ membershipRole: "viewer", defaultRole: "editor" });
    expect(can(resource, "edit_content")).toBe(true);
  });

  it("lets instance admins manage private resources", () => {
    const resource = project({ instanceAdmin: true });
    expect(can(resource, "manage_access")).toBe(true);
  });
});

describe("can", () => {
  it("allows viewers to read but not write", () => {
    const resource = project({ membershipRole: "viewer" });
    expect(can(resource, "view")).toBe(true);
    expect(can(resource, "edit_content")).toBe(false);
  });

  it("allows editors to change content but not settings", () => {
    const resource = project({ membershipRole: "editor" });
    expect(can(resource, "edit_content")).toBe(true);
    expect(can(resource, "manage_workflow")).toBe(false);
  });

  it("allows admins to manage settings and members", () => {
    const resource = project({ membershipRole: "admin" });
    expect(can(resource, "manage_workflow")).toBe(true);
    expect(can(resource, "manage_members")).toBe(true);
  });

  it("makes archived resources read-only", () => {
    const resource = project({ membershipRole: "editor", archived: true });
    expect(can(resource, "view")).toBe(true);
    expect(can(resource, "edit_content")).toBe(false);
    expect(can(resource, "restore")).toBe(false);
  });

  it("lets an archived resource be restored by an admin", () => {
    const resource = project({ membershipRole: "admin", archived: true });
    expect(can(resource, "restore")).toBe(true);
  });

  it("denies access to a resource that does not exist", () => {
    const resource = project({ exists: false, instanceAdmin: true });
    expect(can(resource, "view")).toBe(false);
  });
});

function captureError(callback: () => void): AppError {
  try {
    callback();
  } catch (error) {
    if (error instanceof AppError) {
      return error;
    }
    throw error;
  }

  throw new Error("Expected the callback to throw");
}

describe("assertCan", () => {
  it("throws NOT_FOUND when the caller has no role", () => {
    const error = captureError(() => assertCan(project(), "view"));
    expect(error.code).toBe("NOT_FOUND");
  });

  it("throws FORBIDDEN when the caller has a role but lacks the action", () => {
    const error = captureError(() =>
      assertCan(project({ membershipRole: "editor" }), "manage_members"),
    );
    expect(error.code).toBe("FORBIDDEN");
  });
});
