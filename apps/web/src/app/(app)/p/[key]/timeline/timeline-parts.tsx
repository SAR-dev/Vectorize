"use client";

import type { GanttIssueRow } from "@app/core/gantt";
import { Badge } from "@app/ui";
import {
  AlertTriangle,
  Bug,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Layers,
  ListTree,
} from "lucide-react";
import type { ReactNode } from "react";
import type { TimelineRow } from "@/lib/issue-types";
import type { BarControls, DragState } from "./gantt-math";
import { tentativeSpan } from "./gantt-math";

function renderBar(
  row: GanttIssueRow,
  pxPerDay: number,
  windowStartDay: number,
  drag: DragState | null,
  canEdit: boolean,
  issue: TimelineRow | undefined,
  controls: BarControls,
): ReactNode {
  if (row.kind !== "issue" || !row.span) {
    return null;
  }

  const { span, isMilestone, isEpic, done, depth } = row;
  const isDragging = drag !== null && drag.issueId === row.id;
  const ghost = isDragging ? tentativeSpan(drag) : null;
  const label = issue ? `${issue.key} ${issue.title}` : "";

  if (isMilestone && span) {
    if (ghost) {
      return (
        <span
          aria-hidden="true"
          className="gantt-ghost gantt-ghost--milestone"
          style={{
            left: `${Math.max((ghost.endDay - windowStartDay + 0.5) * pxPerDay - 6, 2)}px`,
          }}
        />
      );
    }
    const left = (span.endDay - windowStartDay + 0.5) * pxPerDay - 6;
    const interactive = canEdit && issue !== undefined;
    return (
      <button
        aria-label={issue?.key}
        className={`gantt-milestone${interactive ? " gantt-milestone--editable" : ""}`}
        style={{ left: `${Math.max(left, 2)}px` }}
        title={label}
        type="button"
        onClick={controls.onOpen}
        onPointerDown={interactive ? controls.onPointerDown : undefined}
        onKeyDown={interactive ? controls.onKeyDown : undefined}
      />
    );
  }

  if (ghost) {
    return (
      <span
        aria-hidden="true"
        className={`gantt-ghost${depth === 1 ? " gantt-ghost--child" : ""}`}
        style={{
          left: `${(ghost.startDay - windowStartDay) * pxPerDay}px`,
          width: `${Math.max((ghost.endDay - ghost.startDay + 1) * pxPerDay, 8)}px`,
        }}
      />
    );
  }

  const left = (span.startDay - windowStartDay) * pxPerDay + 2;
  const width = Math.max((span.endDay - span.startDay + 1) * pxPerDay - 4, 8);
  const showHandles = canEdit && !isEpic && issue !== undefined;
  const className = [
    "gantt-bar",
    isEpic ? "gantt-bar--epic" : null,
    done ? "gantt-bar--done" : null,
    depth === 1 ? "gantt-bar--child" : null,
    canEdit && !isEpic ? "gantt-bar--editable" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      aria-label={issue?.key}
      className={className}
      style={{ left: `${left}px`, width: `${width}px` }}
      title={label}
      type="button"
      onClick={controls.onOpen}
      onPointerDown={controls.onPointerDown}
      onKeyDown={controls.onKeyDown}
    >
      {showHandles ? (
        <>
          <span
            aria-hidden="true"
            className="gantt-bar-handle gantt-bar-handle--start"
            onPointerDown={(event) => controls.onPointerDownHandle(event, "resize-start")}
          />
          <span
            aria-hidden="true"
            className="gantt-bar-handle gantt-bar-handle--end"
            onPointerDown={(event) => controls.onPointerDownHandle(event, "resize-end")}
          />
        </>
      ) : null}
    </button>
  );
}

function GanttRowLabel({
  keyLabel,
  title,
  type,
  depth,
  isEpic,
  isMilestone,
  expanded,
  onOpen,
  onToggle,
  blocked,
  blockedLabel,
}: {
  keyLabel: string;
  title: string;
  type: TimelineRow["type"];
  depth: 0 | 1;
  isEpic: boolean;
  isMilestone: boolean;
  expanded: boolean;
  onOpen: () => void;
  onToggle?: () => void;
  blocked?: boolean;
  blockedLabel?: string;
}) {
  const className = [
    "gantt-row",
    isEpic ? "gantt-row--epic" : null,
    depth === 1 ? "gantt-row--child" : null,
    isMilestone ? "gantt-row--milestone" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      {isEpic && onToggle ? (
        <button
          aria-expanded={expanded}
          aria-label={keyLabel}
          className="gantt-tw gantt-tw-btn"
          onClick={onToggle}
          type="button"
        >
          {expanded ? (
            <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
          )}
        </button>
      ) : (
        <span className="gantt-tw">
          {isMilestone ? (
            <span className="gantt-diamond" aria-hidden="true" />
          ) : (
            <TypeIcon type={type} />
          )}
        </span>
      )}
      <span className="gantt-key font-[family-name:var(--font-mono)]">{keyLabel}</span>
      <button
        className="gantt-title issue-title-button"
        onClick={onOpen}
        type="button"
        title={title}
      >
        {title}
        {blocked ? (
          <Badge className="gantt-blocked" title={blockedLabel ?? "Blocked"} variant="warning">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          </Badge>
        ) : null}
      </button>
    </div>
  );
}

function TypeIcon({ type }: { type: TimelineRow["type"] }) {
  if (type === "bug") {
    return <Bug className="size-4 shrink-0 gantt-type gantt-type--bug" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="size-4 shrink-0 gantt-type gantt-type--epic" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="size-4 shrink-0 gantt-type" aria-hidden="true" />;
  }
  return <CheckSquare className="size-4 shrink-0 gantt-type" aria-hidden="true" />;
}

export { GanttRowLabel, renderBar, TypeIcon };
