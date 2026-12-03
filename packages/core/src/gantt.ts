import type { IssueType, StatusCategory } from "@app/db";

export type GanttZoom = "day" | "week" | "month" | "quarter";

export const GANTT_PX_PER_DAY: Record<GanttZoom, number> = {
  day: 32,
  week: 16,
  month: 5,
  quarter: 2,
};

export type GanttIssue = {
  id: string;
  type: IssueType;
  parentId: string | null;
  startDate: string | null;
  dueDate: string | null;
  statusCategory: StatusCategory;
};

export type GanttLink = {
  id: string;
  sourceId: string;
  targetId: string;
};

export type GanttSpan = {
  startDay: number;
  endDay: number;
};

export type GanttIssueRow = {
  kind: "issue";
  id: string;
  rowIndex: number;
  depth: 0 | 1;
  isEpic: boolean;
  isMilestone: boolean;
  done: boolean;
  span: GanttSpan | null;
};

export type GanttLabelRow = {
  kind: "label";
  label: string;
  rowIndex: number;
};

export type GanttRow = GanttIssueRow | GanttLabelRow;

export type GanttArrow = {
  id: string;
  fromRow: number;
  toRow: number;
  fromDay: number;
  toDay: number;
  conflict: boolean;
};

export type GanttLayout = {
  rows: GanttRow[];
  windowStartDay: number;
  windowEndDay: number;
  totalDays: number;
  todayDay: number;
  pxPerDay: number;
  chartWidth: number;
  arrows: GanttArrow[];
};

export type GanttLayoutOptions = {
  today?: number;
  collapsed?: ReadonlySet<string>;
  unscheduledLabel: string;
};

const DAY_MS = 86_400_000;
const EPOCH = Date.UTC(1970, 0, 1);
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parse a UTC calendar date ("YYYY-MM-DD") into a whole-day offset from the Unix epoch, or null
 * for missing or invalid dates (for example 2024-02-30).
 */
export function parseUtcDay(value: string | null): number | null {
  if (!value) {
    return null;
  }

  const match = DATE_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return Math.round((date.getTime() - EPOCH) / DAY_MS);
}

export function formatUtcDay(day: number): string {
  const date = new Date(EPOCH + day * DAY_MS);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function utcDateForDay(day: number): Date {
  return new Date(EPOCH + day * DAY_MS);
}

/** Today as a whole-day offset, using the local wall-clock date at UTC midnight. */
export function todayUtcDay(): number {
  const now = new Date();
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - EPOCH) / DAY_MS);
}

function spanFor(issue: GanttIssue, children: GanttIssue[]): GanttSpan | null {
  let start: number | null = null;
  let end: number | null = null;
  const consider = (value: number | null) => {
    if (value === null) {
      return;
    }
    if (start === null || value < start) {
      start = value;
    }
    if (end === null || value > end) {
      end = value;
    }
  };

  consider(parseUtcDay(issue.startDate));
  consider(parseUtcDay(issue.dueDate));
  for (const child of children) {
    consider(parseUtcDay(child.startDate));
    consider(parseUtcDay(child.dueDate));
  }

  if (start === null || end === null) {
    return null;
  }

  return { startDay: start, endDay: end };
}

function isMilestone(issue: GanttIssue): boolean {
  return issue.startDate === null && issue.dueDate !== null;
}

/**
 * Deterministic Gantt layout for the timeline view. Issues must be in display order (issue
 * number). Epics render first with their direct children indented (hidden when the epic is in
 * `collapsed`), then standalone scheduled issues, then the unscheduled group. The window spans
 * all issue dates, is clamped to include today, and padded seven days on each side.
 */
export function layoutGantt(
  issues: GanttIssue[],
  links: GanttLink[],
  zoom: GanttZoom,
  options: GanttLayoutOptions,
): GanttLayout {
  const pxPerDay = GANTT_PX_PER_DAY[zoom];
  const today = options.today ?? todayUtcDay();
  const collapsed = options.collapsed;

  const byParent = new Map<string, GanttIssue[]>();
  for (const issue of issues) {
    if (issue.parentId === null) {
      continue;
    }
    const list = byParent.get(issue.parentId) ?? [];
    list.push(issue);
    byParent.set(issue.parentId, list);
  }

  const topLevel = issues.filter((issue) => issue.parentId === null);
  const epics = topLevel.filter((issue) => issue.type === "epic");
  const standalone = topLevel.filter((issue) => issue.type !== "epic");
  const scheduled = standalone.filter(
    (issue) => issue.startDate !== null || issue.dueDate !== null,
  );
  const unscheduled = standalone.filter(
    (issue) => issue.startDate === null && issue.dueDate === null,
  );

  const rows: GanttRow[] = [];
  let rowIndex = 0;
  const pushIssue = (issue: GanttIssue, depth: 0 | 1, children: GanttIssue[]) => {
    rows.push({
      kind: "issue",
      id: issue.id,
      rowIndex: rowIndex++,
      depth,
      isEpic: depth === 0 && issue.type === "epic" && children.length > 0,
      isMilestone: isMilestone(issue),
      done: issue.statusCategory === "done",
      span: spanFor(issue, depth === 0 && issue.type === "epic" ? children : []),
    });
  };

  for (const epic of epics) {
    const children = byParent.get(epic.id) ?? [];
    pushIssue(epic, 0, children);
    if (children.length > 0 && !(collapsed?.has(epic.id) ?? false)) {
      for (const child of children) {
        pushIssue(child, 1, []);
      }
    }
  }
  for (const issue of scheduled) {
    pushIssue(issue, 0, []);
  }
  if (unscheduled.length > 0) {
    rows.push({ kind: "label", label: options.unscheduledLabel, rowIndex: rowIndex++ });
    for (const issue of unscheduled) {
      pushIssue(issue, 0, []);
    }
  }

  let first: number | null = null;
  let last: number | null = null;
  for (const issue of issues) {
    for (const value of [parseUtcDay(issue.startDate), parseUtcDay(issue.dueDate)]) {
      if (value === null) {
        continue;
      }
      if (first === null || value < first) {
        first = value;
      }
      if (last === null || value > last) {
        last = value;
      }
    }
  }

  let startDay = first ?? today - 30;
  let endDay = last ?? startDay;
  if (today < startDay) {
    startDay = today;
  }
  if (today > endDay) {
    endDay = today;
  }
  startDay -= 7;
  endDay += 7;

  const arrows: GanttArrow[] = [];
  for (const link of links) {
    const sourceRow = rows.find(
      (row): row is GanttIssueRow => row.kind === "issue" && row.id === link.sourceId,
    );
    const targetRow = rows.find(
      (row): row is GanttIssueRow => row.kind === "issue" && row.id === link.targetId,
    );
    if (!sourceRow || !targetRow || !sourceRow.span || !targetRow.span) {
      continue;
    }

    const fromDay = sourceRow.span.endDay;
    const toDay = targetRow.span.startDay;
    arrows.push({
      id: link.id,
      fromRow: sourceRow.rowIndex,
      toRow: targetRow.rowIndex,
      fromDay,
      toDay,
      conflict: fromDay > toDay,
    });
  }

  const totalDays = endDay - startDay + 1;

  return {
    rows,
    windowStartDay: startDay,
    windowEndDay: endDay,
    totalDays,
    todayDay: today,
    pxPerDay,
    chartWidth: totalDays * pxPerDay,
    arrows,
  };
}
