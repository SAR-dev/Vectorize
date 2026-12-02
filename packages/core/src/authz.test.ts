import { describe, expect, it } from "vitest";
import { type Action, assertCan, can, highestRole, type ResourceContext, type Role } from "./authz";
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

describe("authorization matrix", () => {
  const actions: Action[] = [
    "view",
    "create_content",
    "edit_content",
    "move_content",
    "delete_content",
    "comment",
    "delete_own_comment",
    "delete_any_comment",
    "manage_workflow",
    "manage_labels",
    "manage_members",
    "manage_access",
    "archive",
    "permanent_delete",
    "restore",
  ];

  const editorActions = new Set<Action>([
    "view",
    "create_content",
    "edit_content",
    "move_content",
    "delete_content",
    "comment",
    "delete_own_comment",
  ]);

  function expected(role: Role | null, action: Action, archived: boolean): boolean {
    if (!role) {
      return false;
    }

    if (archived) {
      if (action === "view") {
        return true;
      }

      return role === "admin" && (action === "restore" || action === "permanent_delete");
    }

    if (role === "admin") {
      return true;
    }

    if (role === "editor") {
      return editorActions.has(action);
    }

    return action === "view";
  }

  it("covers every role, default role, action, and archived state", () => {
    for (const membershipRole of [null, "viewer", "editor", "admin"] as const) {
      for (const defaultRole of [null, "viewer", "editor", "admin"] as const) {
        for (const archived of [false, true]) {
          const resource = project({ membershipRole, defaultRole, archived });
          const effective = highestRole([membershipRole, defaultRole]);

          for (const action of actions) {
            expect(can(resource, action), `${effective}/${archived}/${action}`).toBe(
              expected(effective, action, archived),
            );
          }
        }
      }
    }
  });

  it("lets instance admins act everywhere except on missing resources", () => {
    for (const action of actions) {
      expect(can(project({ instanceAdmin: true }), action)).toBe(true);
      expect(can(project({ instanceAdmin: true, exists: false }), action)).toBe(false);
    }
  });

  it("returns NOT_FOUND for no role and FORBIDDEN for a role without the action", () => {
    expect(() => assertCan(project(), "view")).toThrowError(
      expect.objectContaining({ code: "NOT_FOUND" }),
    );
    expect(() => assertCan(project({ membershipRole: "viewer" }), "manage_members")).toThrowError(
      expect.objectContaining({ code: "FORBIDDEN" }),
    );
  });
});
