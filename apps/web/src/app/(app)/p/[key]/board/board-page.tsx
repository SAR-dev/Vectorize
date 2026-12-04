"use client";

import { Avatar } from "@app/ui";
import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  Bug,
  CheckSquare,
  GripVertical,
  Layers,
  ListTree,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type {
  IssueRow,
  ProjectHeader,
  ProjectLabel,
  ProjectMember,
  ProjectSprint,
  ProjectStatus,
} from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import { useProjectEvents } from "@/lib/use-project-events";
import { IssueDetailPanel } from "../list/issue-detail-panel";
import { NewIssueDialog } from "../list/new-issue-dialog";

type BoardCursor =
  | { kind: "rank"; rank: string; id: string }
  | { kind: "updated"; updatedAt: string; id: string }
  | null;

export function BoardPage({
  project,
  statuses,
  members,
  labels,
  sprints,
  initialIssues,
  initialCursor,
  canComment,
  canEdit,
}: {
  project: ProjectHeader;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  initialIssues: IssueRow[];
  initialCursor: BoardCursor;
  canComment: boolean;
  canEdit: boolean;
}) {
  const t = useTranslations("issues");
  const [issues, setIssues] = useState(initialIssues);
  const [cursor, setCursor] = useState(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [scope, setScope] = useState<"active" | "all">("active");
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useProjectEvents(project.id, () => {
    void reload();
  });

  const activeSprint = sprints.find((sprint) => sprint.state === "active");
  const visibleIssues =
    scope === "active" && activeSprint
      ? issues.filter((issue) => issue.sprintId === activeSprint.id)
      : issues;
  const activeIssue = activeId ? issues.find((issue) => issue.id === activeId) : null;

  async function reload() {
    const [result, links] = await Promise.all([
      trpc.issues.list.query({
        projectId: project.id,
        limit: 100,
        order: "rank",
      }),
      trpc.issues.timelineLinks.query({ projectId: project.id }),
    ]);
    setIssues(result.items);
    setCursor(result.nextCursor);
    setBlockedIds(new Set(links.map((l) => l.targetId)));
  }

  async function loadMore() {
    if (!cursor || loadingMore) {
      return;
    }
    setLoadingMore(true);
    setError(null);
    try {
      const result = await trpc.issues.list.query({
        projectId: project.id,
        limit: 100,
        order: "rank",
        cursor,
      });
      setIssues((current) => [...current, ...result.items]);
      setCursor(result.nextCursor);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("updateFailed"));
    } finally {
      setLoadingMore(false);
    }
  }

  async function move(
    issueId: string,
    toStatusId: string,
    prevIssueId: string | null,
    nextIssueId: string | null,
  ) {
    setError(null);

    try {
      await trpc.issues.move.mutate({
        issueId,
        toStatusId,
        prevIssueId,
        nextIssueId,
      });
      await reload();
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : "Could not move the issue");
      await reload();
    }
  }

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    const issue = issues.find((candidate) => candidate.id === String(event.active.id));
    setActiveId(null);

    if (!issue || !event.over) {
      return;
    }

    const overId = String(event.over.id);
    const overCard = issues.find((candidate) => candidate.id === overId);
    const toStatusId = overId.startsWith("column:")
      ? overId.slice("column:".length)
      : overCard?.status.id;

    if (!toStatusId) {
      return;
    }

    const targetCards = issues.filter(
      (candidate) => candidate.status.id === toStatusId && candidate.id !== issue.id,
    );

    if (overCard) {
      const index = targetCards.findIndex((candidate) => candidate.id === overCard.id);
      void move(
        issue.id,
        toStatusId,
        index > 0 ? (targetCards[index - 1]?.id ?? null) : null,
        overCard.id,
      );
      return;
    }

    void move(issue.id, toStatusId, targetCards.at(-1)?.id ?? null, null);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent mono">{project.key}</span>
            <h1 className="h1">{t("board")}</h1>
          </div>
          <p className="sub">{project.name}</p>
        </div>
        <div className="row">
          {canEdit ? (
            <button className="btn btn--primary" onClick={() => setCreateOpen(true)} type="button">
              <Plus className="nav-icon" aria-hidden="true" />
              {t("createIssue")}
            </button>
          ) : null}
        </div>
      </div>

      <nav className="tabs" aria-label={project.name}>
        <Link className="tab" href={`/p/${project.key}/list`}>
          {t("list")}
        </Link>
        <Link className="tab" aria-current="page" href={`/p/${project.key}/board`}>
          {t("board")}
        </Link>
        <Link className="tab" href={`/p/${project.key}/backlog`}>
          {t("backlog")}
        </Link>
        <Link className="tab" href={`/p/${project.key}/timeline`}>
          {t("timeline")}
        </Link>
      </nav>

      <div
        className="row"
        style={{ justifyContent: "space-between", marginBottom: "var(--space-4)" }}
      >
        <div className="row">
          <button
            aria-pressed={scope === "active"}
            className={scope === "active" ? "btn btn--primary btn--sm" : "btn btn--sm"}
            disabled={!activeSprint}
            onClick={() => setScope("active")}
            type="button"
          >
            {activeSprint ? activeSprint.name : t("noActiveSprint")}
          </button>
          <button
            aria-pressed={scope === "all"}
            className={scope === "all" ? "btn btn--primary btn--sm" : "btn btn--sm"}
            onClick={() => setScope("all")}
            type="button"
          >
            {t("all")} · {issues.length}
          </button>
        </div>
        <span className="subtle">{t("issueCount", { count: visibleIssues.length })}</span>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      <DndContext
        collisionDetection={closestCorners}
        id={`board-${project.id}`}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={onDragEnd}
        onDragStart={onDragStart}
        sensors={sensors}
      >
        <div className="board">
          {statuses
            .filter((status) => !status.boardHidden)
            .map((status) => (
              <BoardColumn
                cards={visibleIssues.filter((issue) => issue.status.id === status.id)}
                key={status.id}
                onMove={move}
                onOpen={setSelectedIssueId}
                status={status}
                statuses={statuses}
                t={t}
                blockedIds={blockedIds}
              />
            ))}
        </div>

        <DragOverlay>
          {activeIssue ? (
            <div className="board-card board-card--overlay">
              <div className="board-card-main">
                <span className="row" style={{ gap: "var(--space-2)" }}>
                  <TypeIcon type={activeIssue.type} />
                  <span className="mono subtle">{activeIssue.key}</span>
                  <span className="badge">{t(priorityKey(activeIssue.priority))}</span>
                </span>
                <strong className="board-card-title">{activeIssue.title}</strong>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {cursor ? (
        <div className="row" style={{ justifyContent: "center", marginTop: "var(--space-5)" }}>
          <button
            className="btn btn--sm"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            type="button"
          >
            {t("loadMore")}
          </button>
        </div>
      ) : null}

      <NewIssueDialog
        members={members}
        onClose={() => setCreateOpen(false)}
        onCreated={(issueId, open) => {
          void reload();
          if (open) {
            setSelectedIssueId(issueId);
          }
        }}
        open={createOpen}
        projectId={project.id}
        statuses={statuses}
      />

      {selectedIssueId ? (
        <IssueDetailPanel
          canComment={canComment}
          canEdit={canEdit}
          issueId={selectedIssueId}
          key={selectedIssueId}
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

function BoardColumn({
  status,
  cards,
  statuses,
  onOpen,
  onMove,
  t,
  blockedIds,
}: {
  status: ProjectStatus;
  cards: IssueRow[];
  statuses: ProjectStatus[];
  onOpen: (id: string) => void;
  onMove: (
    issueId: string,
    toStatusId: string,
    prevIssueId: string | null,
    nextIssueId: string | null,
  ) => Promise<void>;
  t: ReturnType<typeof useTranslations<"issues">>;
  blockedIds: Set<string>;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${status.id}` });
  const estimate = cards.reduce(
    (total, issue) => total + (issue.estimate ? Number(issue.estimate) : 0),
    0,
  );

  return (
    <section
      className={isOver ? "board-column board-column--over" : "board-column"}
      ref={setNodeRef}
    >
      <header className="board-column-head">
        <span className="row" style={{ gap: "var(--space-2)" }}>
          <span className={`dot dot--${status.category}`} />
          <strong>{status.name}</strong>
          <span className="badge">{cards.length}</span>
          {status.wipLimit && cards.length > status.wipLimit ? (
            <span className="badge badge--warning" title={t("wipExceeded")}>
              {t("wipLimit", { count: status.wipLimit })}
            </span>
          ) : null}
        </span>
        <span className="subtle">{estimate > 0 ? `${estimate} pts` : ""}</span>
      </header>

      <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
        <ul className="board-column-body">
          {cards.map((issue) => (
            <BoardCard
              issue={issue}
              key={issue.id}
              onMove={onMove}
              onOpen={onOpen}
              statuses={statuses}
              t={t}
              blocked={blockedIds.has(issue.id)}
            />
          ))}

          {cards.length === 0 ? <li className="subtle board-empty">{t("noIssues")}</li> : null}
        </ul>
      </SortableContext>
    </section>
  );
}

function BoardCard({
  issue,
  statuses,
  onOpen,
  onMove,
  t,
  blocked,
}: {
  issue: IssueRow;
  statuses: ProjectStatus[];
  onOpen: (id: string) => void;
  onMove: (
    issueId: string,
    toStatusId: string,
    prevIssueId: string | null,
    nextIssueId: string | null,
  ) => Promise<void>;
  t: ReturnType<typeof useTranslations<"issues">>;
  blocked?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: issue.id,
    data: { statusId: issue.status.id },
  });

  return (
    <li
      className={isDragging ? "board-card board-card--dragging" : "board-card"}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button className="board-card-main" onClick={() => onOpen(issue.id)} type="button">
        <span className="row" style={{ gap: "var(--space-2)" }}>
          <TypeIcon type={issue.type} />
          <span className="mono subtle">{issue.key}</span>
          <span className="badge">{t(priorityKey(issue.priority))}</span>
        </span>
        <strong className="board-card-title">{issue.title}</strong>
        {blocked ? (
          <span className="badge badge--warning" title={t("blocked")}>
            <AlertTriangle className="nav-icon" aria-hidden="true" />
            {t("blocked")}
          </span>
        ) : null}
        <span className="row" style={{ gap: "var(--space-2)" }}>
          {issue.assignee ? (
            <Avatar name={issue.assignee.name} size="sm" userId={issue.assignee.id} />
          ) : null}
          <span className="subtle">{issue.assignee?.name ?? t("unassigned")}</span>
          {issue.dueDate ? (
            <span className={isOverdue(issue.dueDate) ? "overdue" : "subtle"}>
              {formatDay(issue.dueDate)}
            </span>
          ) : null}
        </span>
        {issue.labels.length > 0 ? (
          <span className="row" style={{ gap: "var(--space-1)" }}>
            {issue.labels.slice(0, 2).map((label) => (
              <span className="badge" key={label.id}>
                {label.name}
              </span>
            ))}
          </span>
        ) : null}
      </button>

      <button
        aria-label={`${t("moveTo")} ${issue.key}`}
        className="drag-handle"
        type="button"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="nav-icon" aria-hidden="true" />
      </button>

      <label className="board-move">
        <span className="visually-hidden">{t("status")}</span>
        <select
          className="input"
          onChange={(event) => {
            const toStatusId = event.target.value;
            if (toStatusId) {
              void onMove(issue.id, toStatusId, null, null);
            }
          }}
          value=""
        >
          <option value="">{t("moveTo")}…</option>
          {statuses
            .filter((candidate) => candidate.id !== issue.status.id)
            .map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
        </select>
      </label>
    </li>
  );
}

function TypeIcon({ type }: { type: IssueRow["type"] }) {
  if (type === "bug") {
    return <Bug className="nav-icon issue-type issue-type--bug" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="nav-icon issue-type issue-type--epic" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="nav-icon issue-type" aria-hidden="true" />;
  }
  return <CheckSquare className="nav-icon issue-type" aria-hidden="true" />;
}

function priorityKey(priority: IssueRow["priority"]): string {
  return `priority${priority.charAt(0).toUpperCase()}${priority.slice(1)}`;
}

function isOverdue(value: string): boolean {
  return new Date(`${value}T23:59:59`).getTime() < Date.now();
}

function formatDay(value: string): string {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(
    new Date(`${value}T00:00:00`),
  );
}
