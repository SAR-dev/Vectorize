"use client";

import { Bug, CheckSquare, ChevronDown, ChevronRight, Layers, ListTree } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ProjectHeader,
  ProjectLabel,
  ProjectMember,
  ProjectSprint,
  ProjectStatus,
  TimelineRow,
} from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import { useProjectEvents } from "@/lib/use-project-events";
import { IssueDetailPanel } from "../list/issue-detail-panel";

type Zoom = "day" | "week" | "month" | "quarter";

const ZOOM_ORDER: Zoom[] = ["quarter", "month", "week", "day"];
const ZOOM_LABELS: {
  zoom: Zoom;
  messageKey: "zoomDay" | "zoomWeek" | "zoomMonth" | "zoomQuarter";
}[] = [
  { zoom: "day", messageKey: "zoomDay" },
  { zoom: "week", messageKey: "zoomWeek" },
  { zoom: "month", messageKey: "zoomMonth" },
  { zoom: "quarter", messageKey: "zoomQuarter" },
];
const ZOOM_PX_PER_DAY: Record<Zoom, number> = {
  day: 32,
  week: 16,
  month: 5,
  quarter: 2,
};

const DAY_MS = 86_400_000;

function parseUtcDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }
  return new Date(Date.UTC(year, month - 1, day));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

function todayUtc(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

type RowDef =
  | {
      kind: "issue";
      issue: TimelineRow;
      depth: 0 | 1;
      isEpic: boolean;
      isMilestone: boolean;
      span: { start: Date | null; end: Date | null };
    }
  | { kind: "label"; label: string };

function spanFor(issue: TimelineRow, children: TimelineRow[]) {
  let start: Date | null = null;
  let end: Date | null = null;
  const consider = (value: Date | null) => {
    if (!value) {
      return;
    }
    if (!start || value < start) {
      start = value;
    }
    if (!end || value > end) {
      end = value;
    }
  };
  consider(parseUtcDate(issue.startDate));
  consider(parseUtcDate(issue.dueDate));
  for (const child of children) {
    consider(parseUtcDate(child.startDate));
    consider(parseUtcDate(child.dueDate));
  }
  return { start, end };
}

function isMilestone(issue: TimelineRow): boolean {
  return !issue.startDate && !!issue.dueDate;
}

type Unit = { label: string; leftDays: number; days: number };

export function TimelinePage({
  project,
  issues: initialIssues,
  statuses,
  members,
  labels,
  sprints,
}: {
  project: ProjectHeader;
  issues: TimelineRow[];
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
}) {
  const t = useTranslations("issues");
  const locale = useLocale();
  const [issues, setIssues] = useState(initialIssues);
  const [zoom, setZoom] = useState<Zoom>("month");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [narrow, setNarrow] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    setNarrow(media.matches);
    const onChange = (event: MediaQueryListEvent) => setNarrow(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useProjectEvents(project.id, () => {
    void reload();
  });

  async function reload() {
    try {
      setIssues(await trpc.issues.timeline.query({ projectId: project.id }));
    } catch {
      // Keep the previous data if the project refetch fails.
    }
  }

  const { rows, windowStart, windowEnd, totalDays, today } = useMemo(() => {
    const byParent = new Map<string, TimelineRow[]>();
    for (const issue of issues) {
      if (!issue.parentId) {
        continue;
      }
      const list = byParent.get(issue.parentId) ?? [];
      list.push(issue);
      byParent.set(issue.parentId, list);
    }

    const topLevel = issues.filter((issue) => issue.parentId === null);
    const epics = topLevel.filter((issue) => issue.type === "epic");
    const standalone = topLevel.filter((issue) => issue.type !== "epic");
    const scheduled = standalone.filter((issue) => issue.startDate || issue.dueDate);
    const unscheduled = standalone.filter((issue) => !issue.startDate && !issue.dueDate);

    const out: RowDef[] = [];
    for (const epic of epics) {
      const children = byParent.get(epic.id) ?? [];
      out.push({
        kind: "issue",
        issue: epic,
        depth: 0,
        isEpic: children.length > 0,
        isMilestone: isMilestone(epic),
        span: spanFor(epic, children),
      });
      if (children.length > 0 && !collapsed.has(epic.id)) {
        for (const child of children) {
          out.push({
            kind: "issue",
            issue: child,
            depth: 1,
            isEpic: false,
            isMilestone: isMilestone(child),
            span: spanFor(child, []),
          });
        }
      }
    }
    for (const issue of scheduled) {
      out.push({
        kind: "issue",
        issue,
        depth: 0,
        isEpic: false,
        isMilestone: isMilestone(issue),
        span: spanFor(issue, []),
      });
    }
    if (unscheduled.length > 0) {
      out.push({ kind: "label", label: t("unscheduled") });
      for (const issue of unscheduled) {
        out.push({
          kind: "issue",
          issue,
          depth: 0,
          isEpic: false,
          isMilestone: false,
          span: { start: null, end: null },
        });
      }
    }

    let first: Date | null = null;
    let last: Date | null = null;
    for (const issue of issues) {
      for (const value of [parseUtcDate(issue.startDate), parseUtcDate(issue.dueDate)]) {
        if (!value) {
          continue;
        }
        if (!first || value < first) {
          first = value;
        }
        if (!last || value > last) {
          last = value;
        }
      }
    }
    const now = todayUtc();
    let start = first ?? addDays(now, -30);
    let end = last ?? start;
    if (now < start) {
      start = now;
    }
    if (now > end) {
      end = now;
    }
    start = addDays(start, -7);
    end = addDays(end, 7);

    return {
      rows: out,
      windowStart: start,
      windowEnd: end,
      totalDays: diffDays(start, end) + 1,
      today: now,
    };
  }, [issues, collapsed, t]);

  const pxPerDay = ZOOM_PX_PER_DAY[zoom];
  const chartWidth = totalDays * pxPerDay;
  const todayLeftDays = diffDays(windowStart, today);
  const showToday = todayLeftDays >= 0 && todayLeftDays < totalDays;

  const units = useMemo<Unit[]>(() => {
    const list: Unit[] = [];
    if (zoom === "day") {
      for (let i = 0; i < totalDays; i++) {
        list.push({
          label: String(addDays(windowStart, i).getUTCDate()),
          leftDays: i,
          days: 1,
        });
      }
      return list;
    }
    if (zoom === "week") {
      const format = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" });
      let cursor = addDays(windowStart, -windowStart.getUTCDay());
      for (; cursor <= windowEnd; cursor = addDays(cursor, 7)) {
        list.push({
          label: format.format(cursor),
          leftDays: diffDays(windowStart, cursor),
          days: 7,
        });
      }
      return list;
    }
    if (zoom === "month") {
      const format = new Intl.DateTimeFormat(locale, { month: "short" });
      let cursor = new Date(Date.UTC(windowStart.getUTCFullYear(), windowStart.getUTCMonth(), 1));
      for (; cursor <= windowEnd; cursor = nextMonth(cursor)) {
        list.push({
          label: format.format(cursor),
          leftDays: diffDays(windowStart, cursor),
          days: diffDays(cursor, nextMonth(cursor)),
        });
      }
      return list;
    }
    let cursor = new Date(
      Date.UTC(windowStart.getUTCFullYear(), Math.floor(windowStart.getUTCMonth() / 3) * 3, 1),
    );
    for (; cursor <= windowEnd; cursor = nextQuarter(cursor)) {
      const next = nextQuarter(cursor);
      list.push({
        label: `Q${Math.floor(cursor.getUTCMonth() / 3) + 1} ${cursor.getUTCFullYear()}`,
        leftDays: diffDays(windowStart, cursor),
        days: diffDays(cursor, next),
      });
    }
    return list;
  }, [zoom, windowStart, windowEnd, totalDays, locale]);

  const weekendSpans = useMemo(() => {
    if (zoom !== "day" && zoom !== "week") {
      return [] as { leftDays: number; days: number }[];
    }
    const spans: { leftDays: number; days: number }[] = [];
    for (let i = 0; i < totalDays; i++) {
      const weekday = addDays(windowStart, i).getUTCDay();
      if (weekday === 0 || weekday === 6) {
        spans.push({ leftDays: i, days: 1 });
      }
    }
    return spans;
  }, [zoom, windowStart, totalDays]);

  const centerOnToday = useCallback(() => {
    const node = scrollRef.current;
    if (!node) {
      return;
    }
    node.scrollTo({
      left: diffDays(windowStart, today) * pxPerDay - node.clientWidth / 2,
      behavior: "smooth",
    });
  }, [windowStart, today, pxPerDay]);

  const stepZoom = useCallback((delta: 1 | -1) => {
    setZoom((current) => {
      const index = ZOOM_ORDER.indexOf(current) + delta;
      const clamped = Math.max(0, Math.min(ZOOM_ORDER.length - 1, index));
      return ZOOM_ORDER[clamped] ?? current;
    });
  }, []);

  useEffect(() => {
    if (narrow) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) {
        return;
      }
      if (event.key === "+" || event.key === "=") {
        stepZoom(1);
      } else if (event.key === "-" || event.key === "_") {
        stepZoom(-1);
      } else if (event.key === "t" || event.key === "T") {
        centerOnToday();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [narrow, stepZoom, centerOnToday]);

  function toggleEpic(epicId: string) {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(epicId)) {
        next.delete(epicId);
      } else {
        next.add(epicId);
      }
      return next;
    });
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent mono">{project.key}</span>
            <h1 className="h1">{t("timeline")}</h1>
          </div>
          <p className="sub">{project.name}</p>
        </div>
      </div>

      <nav className="tabs" aria-label={project.name}>
        <Link className="tab" href={`/p/${project.key}/list`}>
          {t("list")}
        </Link>
        <Link className="tab" href={`/p/${project.key}/board`}>
          {t("board")}
        </Link>
        <Link className="tab" href={`/p/${project.key}/backlog`}>
          {t("backlog")}
        </Link>
        <Link className="tab" aria-current="page" href={`/p/${project.key}/timeline`}>
          {t("timeline")}
        </Link>
      </nav>

      {narrow ? (
        <div className="card" role="note">
          <p className="card-copy" style={{ margin: 0 }}>
            {t("timelineNarrow")}
          </p>
          <div className="row" style={{ marginTop: "var(--space-4)" }}>
            <Link className="btn btn--sm" href={`/p/${project.key}/list`}>
              {t("list")}
            </Link>
          </div>
        </div>
      ) : issues.length === 0 ? (
        <div className="card gantt-empty">
          <p className="card-copy" style={{ margin: 0 }}>
            {t("timelineEmpty")}
          </p>
        </div>
      ) : (
        <>
          <div className="timeline-toolbar">
            <div className="segmented">
              {ZOOM_LABELS.map(({ zoom: value, messageKey }) => (
                <button
                  aria-pressed={zoom === value}
                  className="segmented-option"
                  key={value}
                  onClick={() => setZoom(value)}
                  type="button"
                >
                  {t(messageKey)}
                </button>
              ))}
            </div>
            <button className="btn btn--sm" onClick={centerOnToday} type="button">
              {t("today")}
            </button>
          </div>

          <div className="gantt" ref={scrollRef}>
            <div className="gantt-list">
              <div className="gantt-headrow">{t("key")}</div>
              {rows.map((row) =>
                row.kind === "label" ? (
                  <div className="gantt-rowlabel" key={row.label}>
                    {row.label}
                  </div>
                ) : (
                  <GanttRowLabel
                    depth={row.depth}
                    isEpic={row.isEpic}
                    isMilestone={row.isMilestone}
                    key={row.issue.id}
                    onOpen={() => setSelectedIssueId(row.issue.id)}
                    onToggle={row.isEpic ? () => toggleEpic(row.issue.id) : undefined}
                    title={row.issue.title}
                    type={row.issue.type}
                    keyLabel={row.issue.key}
                    expanded={!collapsed.has(row.issue.id)}
                  />
                ),
              )}
            </div>

            <div className="gantt-chart" style={{ width: `${chartWidth}px` }}>
              <div className="gantt-headrow gantt-headrow--chart" style={{ width: "100%" }}>
                {units.map((unit) => (
                  <span
                    className="gantt-unit"
                    key={`${unit.leftDays}-${unit.label}`}
                    style={{
                      left: `${unit.leftDays * pxPerDay}px`,
                      width: `${unit.days * pxPerDay}px`,
                    }}
                  >
                    {unit.label}
                  </span>
                ))}
                {showToday ? (
                  <span
                    className="today-label"
                    style={{ left: `${(todayLeftDays + 0.5) * pxPerDay}px` }}
                  >
                    {t("today")}
                  </span>
                ) : null}
              </div>

              <div className="gantt-body" style={{ width: "100%" }}>
                {weekendSpans.map((span) => (
                  <div
                    className="gantt-weekend"
                    key={span.leftDays}
                    style={{
                      left: `${span.leftDays * pxPerDay}px`,
                      width: `${span.days * pxPerDay}px`,
                    }}
                  />
                ))}
                {showToday ? (
                  <div
                    className="today-line"
                    style={{ left: `${(todayLeftDays + 0.5) * pxPerDay}px` }}
                  />
                ) : null}
                {rows.map((row) =>
                  row.kind === "label" ? (
                    <div className="gantt-rowline" key={`line-${row.label}`} />
                  ) : (
                    <div className="gantt-rowline" key={`line-${row.issue.id}`}>
                      {renderBar(row, pxPerDay, windowStart, () =>
                        setSelectedIssueId(row.issue.id),
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {selectedIssueId ? (
        <IssueDetailPanel
          issueId={selectedIssueId}
          labels={labels}
          members={members}
          onChanged={() => void reload()}
          onClose={() => setSelectedIssueId(null)}
          sprints={sprints}
          statuses={statuses}
        />
      ) : null}
    </>
  );
}

function nextMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
}

function nextQuarter(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), Math.floor(date.getUTCMonth() / 3) * 3 + 3, 1));
}

function renderBar(
  row: Extract<RowDef, { kind: "issue" }>,
  pxPerDay: number,
  windowStart: Date,
  onOpen: () => void,
): ReactNode {
  const { issue, span, isMilestone, isEpic, depth } = row;

  if (isMilestone && span.end) {
    const left = (diffDays(windowStart, span.end) + 0.5) * pxPerDay - 6;
    return (
      <span
        className="gantt-milestone"
        style={{ left: `${Math.max(left, 2)}px` }}
        title={`${issue.key} ${issue.title}`}
      />
    );
  }

  if (!span.start || !span.end) {
    return null;
  }

  const left = diffDays(windowStart, span.start) * pxPerDay + 2;
  const width = Math.max(diffDays(span.start, span.end) * pxPerDay + pxPerDay - 4, 8);
  const done = issue.status.category === "done";
  const className = [
    "gantt-bar",
    isEpic ? "gantt-bar--epic" : null,
    done ? "gantt-bar--done" : null,
    depth === 1 ? "gantt-bar--child" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      className={className}
      style={{ left: `${left}px`, width: `${width}px` }}
      title={`${issue.key} ${issue.title}`}
      type="button"
      aria-label={issue.key}
      onClick={onOpen}
    />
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
            <ChevronDown className="nav-icon" aria-hidden="true" />
          ) : (
            <ChevronRight className="nav-icon" aria-hidden="true" />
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
      <span className="gantt-key mono">{keyLabel}</span>
      <button className="gantt-title issue-title-button" onClick={onOpen} type="button">
        {title}
      </button>
    </div>
  );
}

function TypeIcon({ type }: { type: TimelineRow["type"] }) {
  if (type === "bug") {
    return <Bug className="nav-icon gantt-type gantt-type--bug" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="nav-icon gantt-type gantt-type--epic" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="nav-icon gantt-type" aria-hidden="true" />;
  }
  return <CheckSquare className="nav-icon gantt-type" aria-hidden="true" />;
}
