"use client";

import {
  Button,
  Checkbox,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
  PageHeader,
  Select,
  ToggleGroup,
  ToggleGroupItem,
} from "@app/ui";
import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { PriorityMark } from "@/components/issue-inline-fields";
import { NewIssueDialog } from "@/components/new-issue-dialog";
import type {
  IssueRow,
  ProjectHeader,
  ProjectLabel,
  ProjectMember,
  ProjectSprint,
  ProjectStatus,
} from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import { useCardFields } from "@/lib/use-card-fields";
import { useProjectEvents } from "@/lib/use-project-events";
import { IssueDetailPanel } from "../list/issue-detail-panel";
import "../summary.css";
import { BoardColumn, priorityKey, TypeIcon } from "./board-parts";
import "./board.css";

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
  initialIssueId,
  canComment,
  canEdit,
  canManageBoard,
  currentUserId,
  boardViews,
}: {
  project: ProjectHeader;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  initialIssues: IssueRow[];
  initialCursor: BoardCursor;
  initialIssueId?: string | null;
  canComment: boolean;
  canEdit: boolean;
  canManageBoard: boolean;
  currentUserId: string;
  boardViews: Array<{
    id: string;
    name: string;
    swimlane: "none" | "assignee" | "priority" | "epic";
    hiddenStatusIds: string[];
    shared: boolean;
  }>;
}) {
  const t = useTranslations("issues");
  const { fields, toggle: toggleField } = useCardFields();
  const [issues, setIssues] = useState(initialIssues);
  const [cursor, setCursor] = useState(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [scope, setScope] = useState<"active" | "all">("active");
  const [swimlane, setSwimlane] = useState<"none" | "assignee" | "priority" | "epic">(
    project.boardSwimlane,
  );
  const [views, setViews] = useState(boardViews);
  const [activeViewId, setActiveViewId] = useState<string>("");
  const [hiddenStatusIds, setHiddenStatusIds] = useState<string[]>([]);
  const [shareView, setShareView] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createStatusId, setCreateStatusId] = useState<string | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(initialIssueId ?? null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useProjectEvents(project.id, () => {
    void reload();
  });

  const activeSprint = sprints.find((sprint) => sprint.state === "active");
  const scopedIssues =
    scope === "active" && activeSprint
      ? issues.filter((issue) => issue.sprintId === activeSprint.id)
      : issues;

  function applyView(viewId: string) {
    setActiveViewId(viewId);
    const view = views.find((entry) => entry.id === viewId);
    if (!view) {
      setHiddenStatusIds([]);
      return;
    }
    setSwimlane(view.swimlane);
    setHiddenStatusIds(view.hiddenStatusIds);
  }

  async function saveCurrentView() {
    const name = window.prompt(t("viewName"));
    if (!name?.trim()) return;
    try {
      const saved = await trpc.boardViews.save.mutate({
        projectId: project.id,
        name: name.trim(),
        swimlane,
        hiddenStatusIds,
        shared: shareView,
      });
      if (!saved) return;
      setViews((current) => {
        const next = current.filter((view) => view.id !== saved.id);
        return [
          ...next,
          {
            id: saved.id,
            name: saved.name,
            swimlane: saved.swimlane as "none" | "assignee" | "priority" | "epic",
            hiddenStatusIds: saved.hiddenStatusIds,
            shared: saved.shared,
          },
        ];
      });
      setActiveViewId(saved.id);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save the view.");
    }
  }

  async function deleteCurrentView() {
    if (!activeViewId) return;
    try {
      await trpc.boardViews.delete.mutate({ projectId: project.id, viewId: activeViewId });
      setViews((current) => current.filter((view) => view.id !== activeViewId));
      setActiveViewId("");
      setHiddenStatusIds([]);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the view.");
    }
  }

  async function changeSwimlane(next: "none" | "assignee" | "priority" | "epic") {
    const previous = swimlane;
    setSwimlane(next);
    try {
      await trpc.projects.updateBoard.mutate({ projectId: project.id, swimlane: next });
    } catch (updateError) {
      setSwimlane(previous);
      setError(updateError instanceof Error ? updateError.message : "Could not update the board.");
    }
  }
  const visibleIssues = scopedIssues.filter((issue) => {
    if (onlyMine && issue.assignee?.id !== currentUserId) {
      return false;
    }
    if (priorityFilter && issue.priority !== priorityFilter) {
      return false;
    }
    if (typeFilter && issue.type !== typeFilter) {
      return false;
    }
    return true;
  });
  const activeIssue = activeId ? issues.find((issue) => issue.id === activeId) : null;
  const sprintDone = activeSprint
    ? issues.filter(
        (issue) => issue.sprintId === activeSprint.id && issue.status.category === "done",
      ).length
    : 0;
  const sprintTotal = activeSprint
    ? issues.filter((issue) => issue.sprintId === activeSprint.id).length
    : 0;
  const sprintPoints = activeSprint
    ? issues
        .filter((issue) => issue.sprintId === activeSprint.id)
        .reduce((total, issue) => total + (issue.estimate ? Number(issue.estimate) : 0), 0)
    : 0;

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

  async function assignToMe(issue: IssueRow) {
    if (issue.assignee?.id === currentUserId) {
      return;
    }
    setError(null);
    try {
      await trpc.issues.update.mutate({
        issueId: issue.id,
        version: issue.version,
        assigneeId: currentUserId,
      });
      await reload();
    } catch (assignError) {
      setError(assignError instanceof Error ? assignError.message : t("updateFailed"));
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
      <PageHeader
        actions={
          canEdit ? (
            <Button onClick={() => setCreateOpen(true)} type="button" variant="primary">
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              {t("createIssue")}
            </Button>
          ) : undefined
        }
        eyebrow={`${project.key} · ${project.name}`}
        title={t("board")}
      />

      <section
        aria-label={t("boardHealth")}
        className="mb-[var(--space-4)] grid grid-cols-[minmax(0,1fr)_auto] gap-x-[var(--space-5)] gap-y-[var(--space-3)] rounded-xl border border-line-subtle bg-surface px-[var(--space-5)] py-[var(--space-4)] shadow-[var(--shadow-sm)] max-[900px]:grid-cols-1"
      >
        <div className="[&_h2]:m-0 [&_h2]:text-[length:var(--text-md)] [&_h2]:font-[number:var(--weight-semibold)] [&_p]:m-0 [&_p]:mt-[var(--space-1)] [&_p]:text-[length:var(--text-xs)]">
          <span className="eyebrow mb-[var(--space-1)]">{t("boardHealth")}</span>
          <h2>{activeSprint?.name ?? t("noActiveSprint")}</h2>
          <p className="text-fg-subtle">
            {activeSprint?.goal ??
              (activeSprint
                ? `${activeSprint.startDate ?? "…"} → ${activeSprint.endDate ?? "…"}`
                : t("createSprintHint"))}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-[var(--space-4)] text-[length:var(--text-xs)] text-fg-subtle max-[900px]:justify-start">
          <span className="inline-flex items-baseline gap-[var(--space-1)]">
            <strong className="text-[length:var(--text-sm)] tabular-nums text-fg">
              {sprintDone}/{sprintTotal}
            </strong>
            {t("done")}
          </span>
          <span className="inline-flex items-baseline gap-[var(--space-1)]">
            <strong className="text-[length:var(--text-sm)] tabular-nums text-fg">
              {sprintPoints}
            </strong>
            pts
          </span>
          <span className="inline-flex items-baseline gap-[var(--space-1)]">
            <strong className="text-[length:var(--text-sm)] tabular-nums text-fg">
              {visibleIssues.length}
            </strong>
            {t("issuesLabel")}
          </span>
        </div>
        <span
          className="col-span-full block h-[5px] overflow-hidden rounded-full bg-subtle"
          aria-hidden="true"
        >
          <span
            className="summary-bar-fill summary-bar-fill--done"
            style={{
              width: `${sprintTotal === 0 ? 0 : Math.round((sprintDone / sprintTotal) * 100)}%`,
            }}
          />
        </span>
      </section>

      <div className="mb-[var(--space-4)] flex flex-wrap items-center gap-x-[var(--space-5)] gap-y-[var(--space-3)] rounded-lg border border-line-subtle bg-surface px-[var(--space-5)] py-[var(--space-3)] text-fg-muted">
        <ToggleGroup
          aria-label={t("board")}
          onValueChange={(value) => {
            if (value) {
              setScope(value as typeof scope);
            }
          }}
          type="single"
          value={scope}
        >
          <ToggleGroupItem disabled={!activeSprint} value="active">
            {activeSprint ? activeSprint.name : t("noActiveSprint")}
          </ToggleGroupItem>
          <ToggleGroupItem value="all">
            {t("all")} · {issues.length}
          </ToggleGroupItem>
        </ToggleGroup>
        <label
          className="flex items-center gap-[var(--space-2)] text-[length:var(--text-xs)] text-fg-muted"
          htmlFor="board-only-mine"
        >
          <Checkbox
            id="board-only-mine"
            checked={onlyMine}
            onChange={(event) => setOnlyMine(event.target.checked)}
          />
          {t("onlyMine")}
        </label>
        <Select
          aria-label={t("filterPriority")}
          className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
          onChange={(event) => setPriorityFilter(event.target.value)}
          value={priorityFilter}
        >
          <option value="">{t("anyPriority")}</option>
          <option value="highest">{t("priorityHighest")}</option>
          <option value="high">{t("priorityHigh")}</option>
          <option value="medium">{t("priorityMedium")}</option>
          <option value="low">{t("priorityLow")}</option>
          <option value="lowest">{t("priorityLowest")}</option>
        </Select>
        <Select
          aria-label={t("filterType")}
          className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
          onChange={(event) => setTypeFilter(event.target.value)}
          value={typeFilter}
        >
          <option value="">{t("anyType")}</option>
          <option value="story">{t("typeStory")}</option>
          <option value="task">{t("typeTask")}</option>
          <option value="bug">{t("typeBug")}</option>
          <option value="epic">{t("typeEpic")}</option>
          <option value="subtask">{t("typeSubtask")}</option>
        </Select>
        <label className="flex flex-wrap items-center gap-[var(--space-2)]" htmlFor="board-view">
          <span className="text-fg-subtle">{t("view")}</span>
          <Select
            id="board-view"
            aria-label={t("view")}
            className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
            onChange={(event) => applyView(event.target.value)}
            value={activeViewId}
          >
            <option value="">{t("defaultView")}</option>
            {views.map((view) => (
              <option key={view.id} value={view.id}>
                {view.name}
              </option>
            ))}
          </Select>
          <Button
            onClick={() => void saveCurrentView()}
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("saveView")}
          </Button>
          <label
            className="flex flex-wrap items-center text-[length:var(--text-xs)] gap-[var(--space-1)]"
            htmlFor="board-share-view"
          >
            <Checkbox
              id="board-share-view"
              checked={shareView}
              onChange={(event) => setShareView(event.target.checked)}
            />
            {t("shareView")}
          </label>
          {activeViewId ? (
            <Button
              onClick={() => void deleteCurrentView()}
              size="sm"
              type="button"
              variant="secondary"
            >
              {t("deleteView")}
            </Button>
          ) : null}
        </label>
        <label
          className="flex flex-wrap items-center gap-[var(--space-2)]"
          htmlFor="board-swimlane"
        >
          <span className="text-fg-subtle">{t("swimlane")}</span>
          <Select
            id="board-swimlane"
            aria-label={t("swimlane")}
            className="w-auto h-[var(--control-sm)] text-[length:var(--text-xs)]"
            disabled={!canManageBoard}
            onChange={(event) =>
              void changeSwimlane(event.target.value as "none" | "assignee" | "priority" | "epic")
            }
            value={swimlane}
          >
            <option value="none">{t("swimlaneNone")}</option>
            <option value="assignee">{t("swimlaneAssignee")}</option>
            <option value="priority">{t("swimlanePriority")}</option>
            <option value="epic">{t("swimlaneEpic")}</option>
          </Select>
        </label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" type="button" variant="secondary">
              <SlidersHorizontal aria-hidden="true" className="size-4 shrink-0" />
              {t("fields")}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t("fields")}</DropdownMenuLabel>
            {(["assignee", "priority", "estimate", "due", "labels"] as const).map((key) => (
              <DropdownMenuCheckboxItem
                checked={fields[key]}
                key={key}
                onCheckedChange={() => toggleField(key)}
              >
                {t(key)}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="text-[length:var(--text-xs)] tabular-nums text-fg-subtle">
          {t("issueCount", { count: visibleIssues.length })}
        </span>
      </div>

      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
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
        <div className="flex items-start gap-[var(--space-4)] overflow-x-auto px-[var(--space-1)] pb-[var(--space-5)] pt-[var(--space-1)] [scroll-snap-type:x_proximity] max-[720px]:flex-col max-[720px]:overflow-x-visible">
          {statuses
            .filter((status) => !status.boardHidden && !hiddenStatusIds.includes(status.id))
            .map((status) => (
              <BoardColumn
                cards={visibleIssues.filter((issue) => issue.status.id === status.id)}
                key={status.id}
                currentUserId={currentUserId}
                fields={fields}
                members={members}
                onAssign={(issue) => void assignToMe(issue)}
                onCreate={() => {
                  setCreateStatusId(status.id);
                  setCreateOpen(true);
                }}
                onMove={move}
                onOpen={setSelectedIssueId}
                status={status}
                statuses={statuses}
                swimlane={swimlane}
                t={t}
                blockedIds={blockedIds}
              />
            ))}
        </div>

        <DragOverlay>
          {activeIssue ? (
            <div className="relative w-[288px] shrink-0 overflow-hidden rounded-lg border border-line bg-surface opacity-95 shadow-[var(--shadow-lg)]">
              <div className="flex w-full flex-col gap-[var(--space-3)] border-0 bg-transparent pb-[var(--space-3)] pl-[var(--space-4)] pr-[var(--space-8)] pt-[var(--space-4)] text-left text-inherit">
                <span className="flex flex-wrap items-center gap-[var(--space-2)]">
                  <TypeIcon type={activeIssue.type} />
                  <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                    {activeIssue.key}
                  </span>
                  <PriorityMark
                    label={t(priorityKey(activeIssue.priority))}
                    priority={activeIssue.priority}
                  />
                </span>
                <strong className="line-clamp-2 overflow-hidden text-[length:var(--text-sm)] font-[number:var(--weight-medium)] leading-[1.45]">
                  {activeIssue.title}
                </strong>
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {cursor ? (
        <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-center mt-[var(--space-5)]">
          <Button
            disabled={loadingMore}
            onClick={() => void loadMore()}
            size="sm"
            type="button"
            variant="secondary"
          >
            {t("loadMore")}
          </Button>
        </div>
      ) : null}

      <NewIssueDialog
        initialStatusId={createStatusId}
        initialSprintId={activeSprint?.id ?? null}
        members={members}
        onClose={() => {
          setCreateOpen(false);
          setCreateStatusId(null);
        }}
        onCreated={(issueId, open) => {
          void reload();
          if (open) {
            setSelectedIssueId(issueId);
          }
        }}
        open={createOpen}
        projectId={project.id}
        sprints={sprints}
        statuses={statuses}
      />

      {selectedIssueId ? (
        <IssueDetailPanel
          canComment={canComment}
          canEdit={canEdit}
          from="board"
          issueId={selectedIssueId}
          key={selectedIssueId}
          labels={labels}
          members={members}
          onChanged={() => void reload()}
          onClose={() => setSelectedIssueId(null)}
          returnTo={`/p/${project.key}/board?issue=${selectedIssueId}`}
          sprints={sprints}
          statuses={statuses}
        />
      ) : null}
    </>
  );
}
