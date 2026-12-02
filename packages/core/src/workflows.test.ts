import { describe, expect, it } from "vitest";
import {
  assertValidWorkflowTemplate,
  chooseTransition,
  initialStatusName,
  resolvedAtForMove,
  WORKFLOW_TEMPLATES,
} from "./workflows";

describe("workflow templates", () => {
  it("satisfy the workflow invariants", () => {
    for (const template of Object.values(WORKFLOW_TEMPLATES)) {
      expect(() => assertValidWorkflowTemplate(template)).not.toThrow();
    }
  });

  it("start in the first todo status", () => {
    expect(initialStatusName(WORKFLOW_TEMPLATES.simple)).toBe("To Do");
    expect(initialStatusName(WORKFLOW_TEMPLATES.dev)).toBe("Backlog");
    expect(initialStatusName(WORKFLOW_TEMPLATES.bug_triage)).toBe("New");
  });

  it("reject an invalid template", () => {
    expect(() =>
      assertValidWorkflowTemplate({
        id: "simple",
        name: "Broken",
        description: "Broken",
        statuses: [{ name: "Only", category: "todo" }],
        transitions: [{ from: null, to: "Missing" }],
      }),
    ).toThrow(/Missing|category/);
  });
});

describe("chooseTransition", () => {
  const rows = [
    { fromStatusId: "a", toStatusId: "b", rules: {} },
    { fromStatusId: null, toStatusId: "c", rules: {} },
  ];

  it("prefers an exact transition", () => {
    expect(chooseTransition(rows, "a", "b")?.isAny).toBe(false);
  });

  it("falls back to the any row", () => {
    expect(chooseTransition(rows, "a", "c")?.isAny).toBe(true);
  });

  it("rejects a missing transition", () => {
    expect(chooseTransition(rows, "b", "c")?.isAny).toBe(true);
    expect(chooseTransition(rows, "b", "a")).toBeNull();
  });

  it("rejects moving to the current status", () => {
    expect(chooseTransition(rows, "c", "c")).toBeNull();
  });
});

describe("resolvedAtForMove", () => {
  const now = new Date("2026-12-02T12:00:00.000Z");

  it("sets resolved_at when entering done", () => {
    expect(
      resolvedAtForMove({
        fromCategory: "in_progress",
        toCategory: "done",
        currentResolvedAt: null,
        now,
      }),
    ).toEqual(now);
  });

  it("clears resolved_at when leaving done", () => {
    expect(
      resolvedAtForMove({
        fromCategory: "done",
        toCategory: "todo",
        currentResolvedAt: now,
        now,
      }),
    ).toBeNull();
  });

  it("keeps the original resolved_at between done statuses", () => {
    const earlier = new Date("2026-12-01T09:00:00.000Z");
    expect(
      resolvedAtForMove({
        fromCategory: "done",
        toCategory: "done",
        currentResolvedAt: earlier,
        now,
      }),
    ).toEqual(earlier);
  });
});
