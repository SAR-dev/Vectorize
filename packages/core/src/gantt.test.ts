import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  formatUtcDay,
  GANTT_PX_PER_DAY,
  type GanttIssue,
  type GanttIssueRow,
  type GanttLayout,
  type GanttLink,
  type GanttZoom,
  layoutGantt,
  parseUtcDay,
} from "./gantt";

function day(value: string): number {
  const parsed = parseUtcDay(value);
  if (parsed === null) {
    throw new Error(`expected a valid date: ${value}`);
  }
  return parsed;
}

function issueRowAt(result: GanttLayout, index: number): GanttIssueRow {
  const row = result.rows[index];
  if (row?.kind !== "issue") {
    throw new Error(`expected an issue row at index ${index}`);
  }
  return row;
}

const TODAY = day("2026-12-03");

const FIXTURE: GanttIssue[] = [
  {
    id: "e1",
    type: "epic",
    parentId: null,
    startDate: "2026-11-16",
    dueDate: "2026-12-18",
    statusCategory: "in_progress",
  },
  {
    id: "c1",
    type: "story",
    parentId: "e1",
    startDate: "2026-11-23",
    dueDate: "2026-11-30",
    statusCategory: "done",
  },
  {
    id: "c2",
    type: "story",
    parentId: "e1",
    startDate: "2026-12-07",
    dueDate: "2026-12-11",
    statusCategory: "in_progress",
  },
  {
    id: "s1",
    type: "story",
    parentId: null,
    startDate: "2026-12-01",
    dueDate: "2026-12-04",
    statusCategory: "todo",
  },
  {
    id: "m1",
    type: "task",
    parentId: null,
    startDate: null,
    dueDate: "2026-12-15",
    statusCategory: "todo",
  },
  {
    id: "u1",
    type: "task",
    parentId: null,
    startDate: null,
    dueDate: null,
    statusCategory: "todo",
  },
];

const LINKS: GanttLink[] = [
  { id: "l1", sourceId: "c1", targetId: "c2" },
  { id: "l2", sourceId: "s1", targetId: "m1" },
  { id: "l3", sourceId: "c2", targetId: "s1" },
];

function layout(overrides: Partial<Parameters<typeof layoutGantt>[3]> = {}) {
  return layoutGantt(FIXTURE, LINKS, "month", {
    today: TODAY,
    unscheduledLabel: "Unscheduled",
    ...overrides,
  });
}

describe("parseUtcDay / formatUtcDay", () => {
  it("parses valid dates to whole-day offsets", () => {
    expect(parseUtcDay("1970-01-01")).toBe(0);
    expect(parseUtcDay("1970-01-02")).toBe(1);
    expect(parseUtcDay("2024-02-29")).toBe(day("2024-01-01") + 31 + 29 - 1);
  });

  it("rejects invalid and out-of-range dates", () => {
    expect(parseUtcDay(null)).toBeNull();
    expect(parseUtcDay("")).toBeNull();
    expect(parseUtcDay("2023-02-29")).toBeNull();
    expect(parseUtcDay("2024-02-30")).toBeNull();
    expect(parseUtcDay("2024-13-01")).toBeNull();
    expect(parseUtcDay("2024-00-10")).toBeNull();
    expect(parseUtcDay("2024-1-1")).toBeNull();
    expect(parseUtcDay("not a date")).toBeNull();
  });

  it("handles month and year boundaries", () => {
    expect(day("2024-12-31") + 1).toBe(parseUtcDay("2025-01-01"));
    expect(day("2024-02-29") + 1).toBe(parseUtcDay("2024-03-01"));
    expect(day("2026-11-30") + 1).toBe(parseUtcDay("2026-12-01"));
  });

  it("round-trips every four-digit-year date", () => {
    const minDay = day("1000-01-01");
    const maxDay = day("9999-12-31");
    fc.assert(
      fc.property(fc.integer({ min: minDay, max: maxDay }), (day) => {
        expect(parseUtcDay(formatUtcDay(day))).toBe(day);
      }),
      { numRuns: 2000 },
    );
  });
});

describe("layoutGantt", () => {
  it("matches the reference layout snapshot", () => {
    expect(layout()).toMatchSnapshot();
  });

  it("is deterministic across calls", () => {
    const a = layoutGantt(FIXTURE, LINKS, "day", {
      today: TODAY,
      collapsed: new Set(),
      unscheduledLabel: "Unscheduled",
    });
    const b = layoutGantt(FIXTURE, LINKS, "day", {
      today: TODAY,
      collapsed: new Set(),
      unscheduledLabel: "Unscheduled",
    });
    expect(a).toEqual(b);
  });

  it("orders rows as epics with children, scheduled, then unscheduled", () => {
    const result = layout();
    expect(result.rows.map((row) => (row.kind === "issue" ? row.id : row.label))).toEqual([
      "e1",
      "c1",
      "c2",
      "s1",
      "m1",
      "Unscheduled",
      "u1",
    ]);
    const epic = issueRowAt(result, 0);
    expect(epic.isEpic).toBe(true);
    expect(epic.depth).toBe(0);
    expect(epic.span).toEqual({ startDay: day("2026-11-16"), endDay: day("2026-12-18") });
    expect(issueRowAt(result, 1).depth).toBe(1);
    expect(issueRowAt(result, 2).isMilestone).toBe(false);
    expect(issueRowAt(result, 4).isMilestone).toBe(true);
  });

  it("hides epic children when the epic is collapsed but keeps the epic span", () => {
    const result = layout({ collapsed: new Set(["e1"]) });
    expect(result.rows.map((row) => (row.kind === "issue" ? row.id : row.label))).toEqual([
      "e1",
      "s1",
      "m1",
      "Unscheduled",
      "u1",
    ]);
    expect(issueRowAt(result, 0).span).toEqual({
      startDay: day("2026-11-16"),
      endDay: day("2026-12-18"),
    });
    // Arrows touching hidden rows (l1, l3) are dropped; l2 stays.
    expect(result.arrows.map((arrow) => arrow.id)).toEqual(["l2"]);
  });

  it("marks a dependency conflict when the blocker ends after the blocked issue starts", () => {
    const result = layout();
    const byId = new Map(result.arrows.map((arrow) => [arrow.id, arrow]));
    // c1 ends 2026-11-30, c2 starts 2026-12-07: fine.
    expect(byId.get("l1")?.conflict).toBe(false);
    // s1 ends 2026-12-04, m1 is a milestone on 2026-12-15: fine.
    expect(byId.get("l2")?.conflict).toBe(false);
    // c2 ends 2026-12-11, s1 starts 2026-12-01: conflict.
    expect(byId.get("l3")?.conflict).toBe(true);
    expect(byId.get("l3")?.fromDay).toBe(parseUtcDay("2026-12-11"));
    expect(byId.get("l3")?.toDay).toBe(parseUtcDay("2026-12-01"));
  });

  it("pads the window seven days and always includes today", () => {
    const result = layout();
    expect(result.windowStartDay).toBe(day("2026-11-16") - 7);
    expect(result.windowEndDay).toBe(day("2026-12-18") + 7);
    expect(result.totalDays).toBe(result.windowEndDay - result.windowStartDay + 1);
    expect(result.totalDays).toBeGreaterThanOrEqual(1);
    expect(result.chartWidth).toBe(result.totalDays * GANTT_PX_PER_DAY.month);

    const noDates = layoutGantt(
      [
        {
          id: "a",
          type: "task",
          parentId: null,
          startDate: null,
          dueDate: null,
          statusCategory: "todo",
        },
      ],
      [],
      "day",
      { today: TODAY, unscheduledLabel: "Unscheduled" },
    );
    expect(noDates.windowStartDay).toBe(TODAY - 30 - 7);
    expect(noDates.windowEndDay).toBe(TODAY + 7);
  });

  it("keeps every invariant under random issues, links, and zoom levels", () => {
    const zoomArb: fc.Arbitrary<GanttZoom> = fc.constantFrom("day", "week", "month", "quarter");
    const dateArb = fc
      .integer({ min: day("2020-01-01"), max: day("2030-12-31") })
      .map(formatUtcDay);
    const optDateArb = fc.oneof(dateArb, fc.constant(null));
    const categoryArb = fc.constantFrom("todo", "in_progress", "done") as fc.Arbitrary<
      GanttIssue["statusCategory"]
    >;
    const typeArb = fc.constantFrom("story", "task", "bug", "subtask") as fc.Arbitrary<
      GanttIssue["type"]
    >;

    const topIssueArb: fc.Arbitrary<GanttIssue> = fc.record({
      id: fc.uuid(),
      type: typeArb,
      parentId: fc.constant(null) as fc.Arbitrary<string | null>,
      startDate: optDateArb,
      dueDate: optDateArb,
      statusCategory: categoryArb,
    });

    const epicArb: fc.Arbitrary<GanttIssue[]> = fc
      .tuple(
        fc.record({
          id: fc.uuid(),
          startDate: optDateArb,
          dueDate: optDateArb,
          statusCategory: categoryArb,
        }),
        fc.array(
          fc.record({
            id: fc.uuid(),
            type: typeArb,
            startDate: optDateArb,
            dueDate: optDateArb,
            statusCategory: categoryArb,
          }),
          { maxLength: 4 },
        ),
      )
      .map(([epic, children]) => [
        {
          id: epic.id,
          type: "epic" as const,
          parentId: null,
          startDate: epic.startDate,
          dueDate: epic.dueDate,
          statusCategory: epic.statusCategory,
        },
        ...children.map((child) => ({ ...child, parentId: epic.id })),
      ]);

    const MAX_INDEX = 60;
    const graphArb: fc.Arbitrary<{ issues: GanttIssue[]; links: GanttLink[] }> = fc
      .tuple(
        fc.array(fc.oneof(topIssueArb, epicArb), { maxLength: 12 }),
        fc.array(
          fc.tuple(fc.integer({ min: 0, max: MAX_INDEX }), fc.integer({ min: 0, max: MAX_INDEX })),
          { maxLength: 8 },
        ),
      )
      .map(([groups, pairs]) => {
        const issues = groups.flat();
        return {
          issues,
          links: pairs
            .filter(([a, b]) => a !== b && a < issues.length && b < issues.length)
            .map(([a, b], index) => ({
              id: `link-${index}`,
              sourceId: issues[a]?.id ?? "",
              targetId: issues[b]?.id ?? "",
            })),
        };
      });

    fc.assert(
      fc.property(graphArb, zoomArb, ({ issues, links }, zoom) => {
        const result = layoutGantt(issues, links, zoom, {
          today: TODAY,
          unscheduledLabel: "Unscheduled",
        });

        expect(result.totalDays).toBeGreaterThanOrEqual(1);
        expect(result.chartWidth).toBe(result.totalDays * GANTT_PX_PER_DAY[zoom]);

        for (const issue of issues) {
          for (const date of [issue.startDate, issue.dueDate]) {
            const day = parseUtcDay(date);
            if (day !== null) {
              expect(day).toBeGreaterThanOrEqual(result.windowStartDay);
              expect(day).toBeLessThanOrEqual(result.windowEndDay);
            }
          }
        }
        expect(result.todayDay).toBeGreaterThanOrEqual(result.windowStartDay);
        expect(result.todayDay).toBeLessThanOrEqual(result.windowEndDay);

        for (const row of result.rows) {
          if (row.kind !== "issue" || !row.span) {
            continue;
          }
          expect(row.span.startDay).toBeLessThanOrEqual(row.span.endDay);
        }

        for (const arrow of result.arrows) {
          expect(arrow.conflict).toBe(arrow.fromDay > arrow.toDay);
          expect(arrow.fromRow).toBeGreaterThanOrEqual(0);
          expect(arrow.fromRow).toBeLessThan(result.rows.length);
          expect(arrow.toRow).toBeGreaterThanOrEqual(0);
          expect(arrow.toRow).toBeLessThan(result.rows.length);
        }
      }),
      { numRuns: 200 },
    );
  });
});
