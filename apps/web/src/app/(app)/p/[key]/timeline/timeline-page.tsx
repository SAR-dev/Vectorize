"use client";

import {
  formatUtcDay,
  type GanttIssueRow,
  layoutGantt,
  parseUtcDay,
  utcDateForDay,
} from "@app/core/gantt";
import { Button, Card, EmptyState, PageHeader, ToggleGroup, ToggleGroupItem } from "@app/ui";
import { TRPCClientError } from "@trpc/client";
import { AlertTriangle, CalendarDays } from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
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
import type { DragState, Unit, Zoom } from "./gantt-math";
import {
  addDays,
  arrowGeometry,
  diffDays,
  HEADER_ROW_HEIGHT,
  nextMonth,
  nextQuarter,
  tentativeSpan,
  VIRTUAL_OVERSCAN,
  VIRTUAL_THRESHOLD,
  ZOOM_LABELS,
  ZOOM_ORDER,
} from "./gantt-math";
import { GanttRowLabel, renderBar } from "./timeline-parts";
import "./timeline.css";

export function TimelinePage({
  project,
  issues: initialIssues,
  links: initialLinks,
  canComment,
  canEdit,
  statuses,
  members,
  labels,
  sprints,
  initialIssueId,
}: {
  project: ProjectHeader;
  issues: TimelineRow[];
  links: { id: string; sourceId: string; targetId: string }[];
  canComment: boolean;
  canEdit: boolean;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  initialIssueId?: string | null;
}) {
  const t = useTranslations("issues");
  const locale = useLocale();
  const [issues, setIssues] = useState(initialIssues);
  const [links, setLinks] = useState(initialLinks);
  const [zoom, setZoom] = useState<Zoom>("month");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(initialIssueId ?? null);
  const [narrow, setNarrow] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [dragError, setDragError] = useState<string | null>(null);
  const [rowHeight, setRowHeight] = useState(36);
  const [scrollView, setScrollView] = useState({ top: 0, height: 0 });
  const scrollRef = useRef<HTMLDivElement>(null);
  const chartBodyRef = useRef<HTMLDivElement>(null);
  const issuesRef = useRef(issues);
  const dragRef = useRef<DragState | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    issuesRef.current = issues;
  }, [issues]);

  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023px)");
    setNarrow(media.matches);
    const onChange = (event: MediaQueryListEvent) => setNarrow(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (narrow) {
      return;
    }
    const node = chartBodyRef.current;
    const rowline = node?.querySelector(".gantt-rowline");
    if (rowline) {
      const height = rowline.getBoundingClientRect().height;
      if (height > 0) {
        setRowHeight(height);
      }
    }
  }, [narrow]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) {
      return;
    }
    const update = () => setScrollView({ top: node.scrollTop, height: node.clientHeight });
    update();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const reload = useCallback(async () => {
    try {
      const [nextIssues, nextLinks] = await Promise.all([
        trpc.issues.timeline.query({ projectId: project.id }),
        trpc.issues.timelineLinks.query({ projectId: project.id }),
      ]);
      setIssues(nextIssues);
      setLinks(nextLinks);
    } catch {
      // Keep the previous data if the project refetch fails.
    }
  }, [project.id]);

  useProjectEvents(project.id, () => {
    void reload();
  });

  const applyDates = useCallback(
    async (issue: TimelineRow, startDate: string | null, dueDate: string | null) => {
      if (startDate === issue.startDate && dueDate === issue.dueDate) {
        return;
      }

      setDragError(null);

      try {
        const result = await trpc.issues.update.mutate({
          issueId: issue.id,
          version: issue.version,
          startDate,
          dueDate,
        });

        setIssues((current) =>
          current.map((row) =>
            row.id === issue.id
              ? {
                  ...row,
                  startDate,
                  dueDate,
                  version: result.version,
                  updatedAt: result.updatedAt,
                }
              : row,
          ),
        );
      } catch (updateError) {
        if (updateError instanceof TRPCClientError && updateError.data?.code === "CONFLICT") {
          void reload();
        } else {
          setDragError(updateError instanceof Error ? updateError.message : t("updateFailed"));
        }
      }
    },
    [reload, t],
  );

  const applyDrag = useCallback(
    async (state: DragState) => {
      const issue = issuesRef.current.find((row) => row.id === state.issueId);
      const span = tentativeSpan(state);
      if (!issue || !span) {
        return;
      }

      if (state.mode === "create") {
        const day = formatUtcDay(span.startDay);
        void applyDates(issue, day, day);
        return;
      }

      if (state.mode === "move") {
        const startDate = state.originStartDay === null ? null : formatUtcDay(span.startDay);
        const dueDate = state.originEndDay === null ? null : formatUtcDay(span.endDay);
        void applyDates(issue, startDate, dueDate);
        return;
      }

      if (state.mode === "resize-start") {
        void applyDates(issue, formatUtcDay(span.startDay), issue.dueDate);
        return;
      }

      void applyDates(issue, issue.startDate, formatUtcDay(span.endDay));
    },
    [applyDates],
  );

  const layout = useMemo(
    () =>
      layoutGantt(
        issues.map((issue) => ({
          id: issue.id,
          type: issue.type,
          parentId: issue.parentId,
          startDate: issue.startDate,
          dueDate: issue.dueDate,
          statusCategory: issue.status.category,
        })),
        links,
        zoom,
        { collapsed, unscheduledLabel: t("unscheduled") },
      ),
    [issues, links, zoom, collapsed, t],
  );

  const pxPerDay = layout.pxPerDay;
  const chartWidth = layout.chartWidth;
  const totalDays = layout.totalDays;
  const windowStartDay = layout.windowStartDay;
  const windowStart = utcDateForDay(windowStartDay);
  const windowEnd = utcDateForDay(layout.windowEndDay);
  const todayLeftDays = layout.todayDay - windowStartDay;
  const showToday = todayLeftDays >= 0 && todayLeftDays < totalDays;
  const issueById = useMemo(() => new Map(issues.map((issue) => [issue.id, issue])), [issues]);
  const blockedIds = useMemo(() => new Set(links.map((l) => l.targetId)), [links]);

  const dragActive = drag !== null;

  useEffect(() => {
    if (!dragActive) {
      return;
    }

    function onMove(event: PointerEvent) {
      setDrag((current) =>
        current
          ? { ...current, deltaDays: Math.round((event.clientX - current.startX) / pxPerDay) }
          : current,
      );
    }

    function onEnd() {
      const current = dragRef.current;
      suppressClick.current = current !== null && Math.abs(current.deltaDays) > 0;
      setDrag(null);
      if (current) {
        void applyDrag(current);
      }
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onEnd);
    window.addEventListener("pointercancel", onEnd);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onEnd);
      window.removeEventListener("pointercancel", onEnd);
    };
  }, [dragActive, pxPerDay, applyDrag]);

  function startDrag(state: DragState) {
    setDragError(null);
    setDrag(state);
  }

  function onBarPointerDown(event: ReactPointerEvent, row: GanttIssueRow, issue: TimelineRow) {
    if (!canEdit || row.isEpic || event.button !== 0) {
      return;
    }
    startDrag({
      issueId: issue.id,
      mode: "move",
      startX: event.clientX,
      originStartDay: parseUtcDay(issue.startDate),
      originEndDay: parseUtcDay(issue.dueDate),
      deltaDays: 0,
    });
  }

  function onHandlePointerDown(
    event: ReactPointerEvent,
    issue: TimelineRow,
    mode: "resize-start" | "resize-end",
  ) {
    event.preventDefault();
    event.stopPropagation();
    startDrag({
      issueId: issue.id,
      mode,
      startX: event.clientX,
      originStartDay: parseUtcDay(issue.startDate),
      originEndDay: parseUtcDay(issue.dueDate),
      deltaDays: 0,
    });
  }

  function onRowlinePointerDown(event: ReactPointerEvent, issue: TimelineRow) {
    if (!canEdit || event.button !== 0) {
      return;
    }
    const node = chartBodyRef.current;
    if (!node) {
      return;
    }
    const rect = node.getBoundingClientRect();
    const day = windowStartDay + Math.round((event.clientX - rect.left) / pxPerDay);
    event.preventDefault();
    startDrag({
      issueId: issue.id,
      mode: "create",
      startX: event.clientX,
      originStartDay: day,
      originEndDay: day,
      deltaDays: 0,
    });
  }

  function onBarKeyDown(event: ReactKeyboardEvent, row: GanttIssueRow, issue: TimelineRow) {
    if (!canEdit || row.isEpic) {
      return;
    }
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    event.preventDefault();
    const step = (event.shiftKey ? 7 : 1) * (event.key === "ArrowLeft" ? -1 : 1);
    const start = parseUtcDay(issue.startDate);
    const end = parseUtcDay(issue.dueDate);
    void applyDates(
      issue,
      start === null ? null : formatUtcDay(start + step),
      end === null ? null : formatUtcDay(end + step),
    );
  }

  function openIssue(row: GanttIssueRow) {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    setSelectedIssueId(row.id);
  }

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
        const leftDays = diffDays(windowStart, cursor);
        list.push({
          label: format.format(cursor),
          leftDays,
          days: Math.min(7, totalDays - leftDays),
        });
      }
      return list;
    }
    if (zoom === "month") {
      const format = new Intl.DateTimeFormat(locale, { month: "short" });
      let cursor = new Date(Date.UTC(windowStart.getUTCFullYear(), windowStart.getUTCMonth(), 1));
      for (; cursor <= windowEnd; cursor = nextMonth(cursor)) {
        const leftDays = diffDays(windowStart, cursor);
        list.push({
          label: format.format(cursor),
          leftDays,
          days: Math.min(diffDays(cursor, nextMonth(cursor)), totalDays - leftDays),
        });
      }
      return list;
    }
    let cursor = new Date(
      Date.UTC(windowStart.getUTCFullYear(), Math.floor(windowStart.getUTCMonth() / 3) * 3, 1),
    );
    for (; cursor <= windowEnd; cursor = nextQuarter(cursor)) {
      const next = nextQuarter(cursor);
      const leftDays = diffDays(windowStart, cursor);
      list.push({
        label: `Q${Math.floor(cursor.getUTCMonth() / 3) + 1} ${cursor.getUTCFullYear()}`,
        leftDays,
        days: Math.min(diffDays(cursor, next), totalDays - leftDays),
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
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({
      left: todayLeftDays * pxPerDay - node.clientWidth / 2,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [todayLeftDays, pxPerDay]);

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

  const bodyHeight = layout.rows.length * rowHeight;

  const virtualize = layout.rows.length > VIRTUAL_THRESHOLD;
  const viewportTop = Math.max(0, scrollView.top - HEADER_ROW_HEIGHT);
  const viewportHeight = scrollView.height || 720;
  const startIndex = virtualize
    ? Math.max(0, Math.floor(viewportTop / rowHeight) - VIRTUAL_OVERSCAN)
    : 0;
  const endIndex = virtualize
    ? Math.min(
        layout.rows.length,
        Math.ceil((viewportTop + viewportHeight) / rowHeight) + VIRTUAL_OVERSCAN,
      )
    : layout.rows.length;
  const visibleRows = layout.rows.slice(startIndex, endIndex);
  const topSpacer = virtualize ? startIndex * rowHeight : 0;
  const bottomSpacer = virtualize ? (layout.rows.length - endIndex) * rowHeight : 0;

  return (
    <>
      <PageHeader eyebrow={`${project.key} · ${project.name}`} title={t("timeline")} />

      {narrow ? (
        <Card className="p-[var(--space-6)]" role="note">
          <p className="m-0 text-[length:var(--text-sm)] text-fg-muted">{t("timelineNarrow")}</p>
          <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-4)]">
            <Button asChild size="sm" variant="secondary">
              <Link href={`/p/${project.key}/list`}>{t("list")}</Link>
            </Button>
          </div>
        </Card>
      ) : issues.length === 0 ? (
        <EmptyState
          action={
            <Button asChild variant="secondary">
              <Link href={`/p/${project.key}/list`}>{t("list")}</Link>
            </Button>
          }
          icon={<CalendarDays aria-hidden="true" className="size-4 shrink-0" />}
          title={t("timelineEmpty")}
        />
      ) : (
        <>
          <div className="timeline-toolbar">
            <ToggleGroup
              aria-label={t("timeline")}
              onValueChange={(value) => {
                if (value) {
                  setZoom(value as typeof zoom);
                }
              }}
              type="single"
              value={zoom}
            >
              {ZOOM_LABELS.map(({ zoom: value, messageKey }) => (
                <ToggleGroupItem key={value} value={value}>
                  {t(messageKey)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <Button onClick={centerOnToday} size="sm" type="button" variant="secondary">
              {t("today")}
            </Button>
          </div>

          {dragError ? (
            <p
              className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
              role="alert"
            >
              {dragError}
            </p>
          ) : null}

          <div className="gantt" ref={scrollRef}>
            <div className="gantt-list">
              <div className="gantt-headrow">{t("key")}</div>
              {topSpacer > 0 ? <div aria-hidden="true" style={{ height: topSpacer }} /> : null}
              {visibleRows.map((row) =>
                row.kind === "label" ? (
                  <div className="gantt-rowlabel" key={row.label}>
                    {row.label}
                  </div>
                ) : (
                  <GanttRowLabel
                    depth={row.depth}
                    isEpic={row.isEpic}
                    isMilestone={row.isMilestone}
                    key={row.id}
                    onOpen={() => openIssue(row)}
                    onToggle={row.isEpic ? () => toggleEpic(row.id) : undefined}
                    title={issueById.get(row.id)?.title ?? ""}
                    type={issueById.get(row.id)?.type ?? "task"}
                    keyLabel={issueById.get(row.id)?.key ?? ""}
                    expanded={!collapsed.has(row.id)}
                    blocked={blockedIds.has(row.id)}
                    blockedLabel={t("blocked")}
                  />
                ),
              )}
              {bottomSpacer > 0 ? (
                <div aria-hidden="true" style={{ height: bottomSpacer }} />
              ) : null}
            </div>

            <div className="gantt-chart min-w-full" style={{ width: `${chartWidth}px` }}>
              <div className="gantt-headrow gantt-headrow--chart w-full">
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

              <div className="gantt-body w-full" ref={chartBodyRef}>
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
                {topSpacer > 0 ? <div aria-hidden="true" style={{ height: topSpacer }} /> : null}
                {visibleRows.map((row) =>
                  row.kind === "label" ? (
                    <div className="gantt-rowline" key={`line-${row.label}`} />
                  ) : (
                    <div
                      className="gantt-rowline"
                      key={`line-${row.id}`}
                      onPointerDown={
                        row.span === null
                          ? (event) => {
                              const issue = issueById.get(row.id);
                              if (issue) {
                                onRowlinePointerDown(event, issue);
                              }
                            }
                          : undefined
                      }
                    >
                      {renderBar(
                        row,
                        pxPerDay,
                        windowStartDay,
                        drag,
                        canEdit,
                        issueById.get(row.id),
                        {
                          onOpen: () => openIssue(row),
                          onPointerDown: (event) => {
                            const issue = issueById.get(row.id);
                            if (issue) {
                              onBarPointerDown(event, row, issue);
                            }
                          },
                          onPointerDownHandle: (event, mode) => {
                            const issue = issueById.get(row.id);
                            if (issue) {
                              onHandlePointerDown(event, issue, mode);
                            }
                          },
                          onKeyDown: (event) => {
                            const issue = issueById.get(row.id);
                            if (issue) {
                              onBarKeyDown(event, row, issue);
                            }
                          },
                        },
                      )}
                    </div>
                  ),
                )}
                {bottomSpacer > 0 ? (
                  <div aria-hidden="true" style={{ height: bottomSpacer }} />
                ) : null}
                {layout.arrows.length > 0 ? (
                  <svg
                    aria-hidden="true"
                    className="gantt-arrow"
                    height={bodyHeight}
                    width={chartWidth}
                  >
                    {layout.arrows.map((arrow) => {
                      const x1 = (arrow.fromDay - windowStartDay + 1) * pxPerDay;
                      const x2 = (arrow.toDay - windowStartDay) * pxPerDay;
                      const y1 = arrow.fromRow * rowHeight + rowHeight / 2;
                      const y2 = arrow.toRow * rowHeight + rowHeight / 2;
                      const geometry = arrowGeometry(x1, y1, x2, y2);
                      return (
                        <g
                          key={arrow.id}
                          className={arrow.conflict ? "gantt-arrow--conflict" : undefined}
                        >
                          <path d={geometry.line} />
                          <polygon points={geometry.head} />
                        </g>
                      );
                    })}
                  </svg>
                ) : null}
                {layout.arrows
                  .filter((arrow) => arrow.conflict)
                  .map((arrow) => (
                    <span
                      className="gantt-warn"
                      key={`warn-${arrow.id}`}
                      title={t("scheduleConflict")}
                      style={{
                        left: `${(arrow.toDay - windowStartDay) * pxPerDay + 14}px`,
                        top: `${arrow.toRow * rowHeight + rowHeight / 2 - 7}px`,
                      }}
                    >
                      <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </>
      )}

      {selectedIssueId ? (
        <IssueDetailPanel
          canComment={canComment}
          canEdit={canEdit}
          from="timeline"
          issueId={selectedIssueId}
          key={selectedIssueId}
          labels={labels}
          members={members}
          onChanged={() => void reload()}
          onClose={() => setSelectedIssueId(null)}
          returnTo={`/p/${project.key}/timeline?issue=${selectedIssueId}`}
          sprints={sprints}
          statuses={statuses}
        />
      ) : null}
    </>
  );
}
