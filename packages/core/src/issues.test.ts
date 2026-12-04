import { describe, expect, it } from "vitest";
import { isOpenIssue } from "./issues";

describe("isOpenIssue", () => {
  it("treats todo and in-progress statuses as open", () => {
    expect(isOpenIssue({ status: { category: "todo" } })).toBe(true);
    expect(isOpenIssue({ status: { category: "in_progress" } })).toBe(true);
  });

  it("treats done as closed", () => {
    expect(isOpenIssue({ status: { category: "done" } })).toBe(false);
  });
});
