import type { GanttSpan, GanttZoom } from "@app/core/gantt";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";

export type Zoom = GanttZoom;

export const ZOOM_ORDER: Zoom[] = ["quarter", "month", "week", "day"];
export const ZOOM_LABELS: {
  zoom: Zoom;
  messageKey: "zoomDay" | "zoomWeek" | "zoomMonth" | "zoomQuarter";
}[] = [
  { zoom: "day", messageKey: "zoomDay" },
  { zoom: "week", messageKey: "zoomWeek" },
  { zoom: "month", messageKey: "zoomMonth" },
  { zoom: "quarter", messageKey: "zoomQuarter" },
];

const DAY_MS = 86_400_000;
const HEAD_SIZE = 6;
export const HEADER_ROW_HEIGHT = 32;
export const VIRTUAL_THRESHOLD = 200;
export const VIRTUAL_OVERSCAN = 10;

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

type DragMode = "move" | "resize-start" | "resize-end" | "create";

export type DragState = {
  issueId: string;
  mode: DragMode;
  startX: number;
  originStartDay: number | null;
  originEndDay: number | null;
  deltaDays: number;
};

export function tentativeSpan(drag: DragState): GanttSpan | null {
  const { originStartDay, originEndDay, deltaDays, mode } = drag;

  if (mode === "create") {
    const day = (originStartDay ?? originEndDay ?? 0) + deltaDays;
    return { startDay: day, endDay: day };
  }

  if (mode === "move") {
    if (originStartDay === null && originEndDay === null) {
      return null;
    }
    const start = originStartDay === null ? null : originStartDay + deltaDays;
    const end = originEndDay === null ? null : originEndDay + deltaDays;
    return { startDay: start ?? end ?? 0, endDay: end ?? start ?? 0 };
  }

  if (originStartDay === null || originEndDay === null) {
    return null;
  }

  if (mode === "resize-start") {
    // The start edge can never pass the due date.
    return { startDay: Math.min(originStartDay + deltaDays, originEndDay), endDay: originEndDay };
  }

  // The due edge can never pass the start date.
  return { startDay: originStartDay, endDay: Math.max(originEndDay + deltaDays, originStartDay) };
}

export function arrowGeometry(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): { line: string; head: string } {
  if (x2 >= x1 + HEAD_SIZE) {
    return {
      line: `M ${x1} ${y1} L ${x2 - HEAD_SIZE} ${y2}`,
      head: `${x2},${y2} ${x2 - HEAD_SIZE},${y2 - 3.5} ${x2 - HEAD_SIZE},${y2 + 3.5}`,
    };
  }

  // The target starts before the source ends: route out, down/up, and back.
  const mid = x1 + 12;
  return {
    line: `M ${x1} ${y1} L ${mid} ${y1} L ${mid} ${y2} L ${x2 + HEAD_SIZE} ${y2}`,
    head: `${x2},${y2} ${x2 + HEAD_SIZE},${y2 - 3.5} ${x2 + HEAD_SIZE},${y2 + 3.5}`,
  };
}

export type Unit = { label: string; leftDays: number; days: number };

export function nextMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

export function nextQuarter(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), Math.floor(date.getUTCMonth() / 3) * 3 + 3, 1));
}

export type BarControls = {
  onOpen: () => void;
  onPointerDown: (event: ReactPointerEvent) => void;
  onPointerDownHandle: (event: ReactPointerEvent, mode: "resize-start" | "resize-end") => void;
  onKeyDown: (event: ReactKeyboardEvent) => void;
};
