import { describe, expect, it } from "vitest";
import {
  defaultRoleForAccess,
  normalizeProjectKey,
  projectKeyError,
  suggestProjectKey,
} from "./projects";

describe("project keys", () => {
  it("normalizes case and whitespace", () => {
    expect(normalizeProjectKey("  proj ")).toBe("PROJ");
  });

  it("accepts 2–10 uppercase letters or digits", () => {
    expect(projectKeyError("AB")).toBeNull();
    expect(projectKeyError("PROJ123")).toBeNull();
  });

  it("rejects invalid and reserved keys", () => {
    expect(projectKeyError("A")).toBe("KEY_INVALID");
    expect(projectKeyError("PROJ-1")).toBe("KEY_INVALID");
    expect(projectKeyError("1PROJ")).toBe("KEY_INVALID");
    expect(projectKeyError("ADMIN")).toBe("KEY_RESERVED");
  });

  it("suggests a readable key from a name", () => {
    expect(suggestProjectKey("Product website")).toBe("PW");
    expect(suggestProjectKey("Website")).toBe("WEBS");
    expect(suggestProjectKey("請求書")).toBe("PROJ");
    expect(suggestProjectKey("Admin")).toBe("ADMI");
  });
});

describe("defaultRoleForAccess", () => {
  it("maps access choices to the project default role", () => {
    expect(defaultRoleForAccess("private")).toBeNull();
    expect(defaultRoleForAccess("view")).toBe("viewer");
    expect(defaultRoleForAccess("edit")).toBe("editor");
  });
});
