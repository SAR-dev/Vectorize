"use client";

import {
  Avatar,
  Badge,
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@app/ui";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  AlertTriangle,
  Bug,
  CheckSquare,
  GripVertical,
  Layers,
  ListTree,
  MoreHorizontal,
  Plus,
} from "lucide-react";
import type { useTranslations } from "next-intl";
import { Fragment } from "react";
import { PriorityMark } from "@/components/issue-inline-fields";
import type { IssueRow, ProjectMember, ProjectStatus } from "@/lib/issue-types";
import type { CardFields } from "@/lib/use-card-fields";

export function BoardColumn({
  status,
  cards,
  statuses,
  members,
  swimlane,
  onOpen,
  onMove,
  onCreate,
  onAssign,
  currentUserId,
  fields,
  t,
  blockedIds,
}: {
  status: ProjectStatus;
  cards: IssueRow[];
  statuses: ProjectStatus[];
  members: ProjectMember[];
  swimlane: "none" | "assignee" | "priority" | "epic";
  currentUserId: string;
  fields: CardFields;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onAssign: (issue: IssueRow) => void;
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

  const groups = (() => {
    if (swimlane === "none" || cards.length === 0) {
      return [] as Array<{ key: string; label: string; cards: IssueRow[] }>;
    }

    if (swimlane === "assignee") {
      const byKey = new Map<string, IssueRow[]>();
      for (const issue of cards) {
        const key = issue.assignee?.id ?? "__unassigned";
        byKey.set(key, [...(byKey.get(key) ?? []), issue]);
      }
      const ordered: Array<{ key: string; label: string; cards: IssueRow[] }> = [];
      for (const member of members) {
        const memberCards = byKey.get(member.id);
        if (memberCards) {
          ordered.push({ key: member.id, label: member.name, cards: memberCards });
        }
      }
      const unassigned = byKey.get("__unassigned");
      if (unassigned) {
        ordered.push({ key: "__unassigned", label: t("unassigned"), cards: unassigned });
      }
      return ordered;
    }

    if (swimlane === "epic") {
      const byKey = new Map<string, { label: string; cards: IssueRow[] }>();
      for (const issue of cards) {
        const key = issue.parent?.id ?? "__no_epic";
        const label = issue.parent ? `${issue.parent.key} · ${issue.parent.title}` : t("noEpic");
        const group = byKey.get(key) ?? { label, cards: [] };
        group.cards.push(issue);
        byKey.set(key, group);
      }
      return [...byKey.entries()]
        .sort(([, left], [, right]) => left.label.localeCompare(right.label))
        .map(([key, group]) => ({ key, label: group.label, cards: group.cards }));
    }

    return (["highest", "high", "medium", "low", "lowest"] as const)
      .map((priority) => ({
        key: priority,
        label: t(priorityKey(priority)),
        cards: cards.filter((issue) => issue.priority === priority),
      }))
      .filter((group) => group.cards.length > 0);
  })();

  const renderCard = (issue: IssueRow) => (
    <BoardCard
      issue={issue}
      key={issue.id}
      currentUserId={currentUserId}
      fields={fields}
      onAssign={onAssign}
      onMove={onMove}
      onOpen={onOpen}
      statuses={statuses}
      t={t}
      blocked={blockedIds.has(issue.id)}
    />
  );

  return (
    <section
      className={cn(
        "flex max-h-[calc(100vh-248px)] w-[304px] min-w-[304px] flex-col gap-[var(--space-1)] rounded-xl border border-line-subtle bg-subtle p-[var(--space-2)] [scroll-snap-align:start] max-[720px]:max-h-none max-[720px]:w-full max-[720px]:min-w-0",
        isOver && "border-accent bg-accent-subtle",
        status.category === "done"
          ? "shadow-[inset_0_2px_0_var(--status-done),var(--shadow-sm)]"
          : status.category === "in_progress"
            ? "shadow-[inset_0_2px_0_var(--status-in-progress),var(--shadow-sm)]"
            : "shadow-[inset_0_2px_0_var(--status-todo),var(--shadow-sm)]",
      )}
      data-category={status.category}
      data-testid="board-column"
      ref={setNodeRef}
    >
      <header className="flex items-center justify-between gap-[var(--space-2)] px-[var(--space-2)] pb-[var(--space-2)] pt-[var(--space-3)] text-[length:var(--text-sm)]">
        <span className="flex flex-wrap items-center gap-[var(--space-2)]">
          <span className={`dot dot--${status.category}`} />
          <strong>{status.name}</strong>
          <Badge>{cards.length}</Badge>
          {status.wipLimit && cards.length > status.wipLimit ? (
            <Badge title={t("wipExceeded")} variant="warning">
              {t("wipLimit", { count: status.wipLimit })}
            </Badge>
          ) : null}
        </span>
        <span className="flex flex-wrap items-center gap-[var(--space-2)]">
          <span className="text-fg-subtle">{estimate > 0 ? `${estimate} pts` : ""}</span>
          <button
            aria-label={t("createIssueHere")}
            className="flex size-[var(--control-sm)] items-center justify-center rounded-sm border-0 bg-transparent text-fg-subtle hover:bg-subtle hover:text-fg"
            onClick={onCreate}
            type="button"
          >
            <Plus aria-hidden="true" className="size-4 shrink-0" />
          </button>
        </span>
      </header>

      <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
        <ul className="m-0 flex min-h-[96px] list-none flex-col gap-[var(--space-2)] overflow-y-auto p-[var(--space-1)] max-[720px]:max-h-none max-[720px]:overflow-y-visible">
          {swimlane === "none"
            ? cards.map(renderCard)
            : groups.map((group) => (
                <Fragment key={group.key}>
                  <li
                    className="flex items-center justify-between gap-[var(--space-2)] px-[var(--space-2)] pb-[var(--space-1)] pt-[var(--space-2)] text-[length:var(--text-xs)] font-[number:var(--weight-semibold)] uppercase tracking-[0.04em] text-fg-subtle"
                    data-testid="board-swimlane-head"
                  >
                    <span>{group.label}</span>
                    <Badge>{group.cards.length}</Badge>
                  </li>
                  {group.cards.map(renderCard)}
                </Fragment>
              ))}

          {cards.length === 0 ? (
            <li className="flex min-h-[84px] items-center justify-center rounded-lg border border-dashed border-line px-[var(--space-3)] py-[var(--space-5)] text-center text-[length:var(--text-xs)]">
              <Button onClick={onCreate} size="sm" type="button" variant="ghost">
                <Plus aria-hidden="true" className="size-4 shrink-0" />
                {t("createIssueHere")}
              </Button>
            </li>
          ) : null}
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
  onAssign,
  currentUserId,
  fields,
  t,
  blocked,
}: {
  issue: IssueRow;
  statuses: ProjectStatus[];
  currentUserId: string;
  fields: CardFields;
  onOpen: (id: string) => void;
  onAssign: (issue: IssueRow) => void;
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
      className={cn(
        "group relative shrink-0 overflow-hidden rounded-lg border border-line-subtle bg-surface transition-[border-color,box-shadow] duration-[var(--motion-fast)] ease-[var(--ease)] hover:border-line hover:shadow-[var(--shadow-sm)]",
        isDragging && "opacity-[0.35]",
      )}
      data-testid="board-card"
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="flex w-full flex-col gap-[var(--space-3)] border-0 bg-transparent pb-[var(--space-3)] pl-[var(--space-4)] pr-[var(--space-8)] pt-[var(--space-4)] text-left text-inherit"
        onClick={() => onOpen(issue.id)}
        type="button"
      >
        <span className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
          <TypeIcon type={issue.type} />
          <span className="font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-subtle">
            {issue.key}
          </span>
          {fields.priority ? (
            <PriorityMark label={t(priorityKey(issue.priority))} priority={issue.priority} />
          ) : null}
          {fields.estimate && issue.estimate ? (
            <Badge title={t("estimate")}>{issue.estimate}</Badge>
          ) : null}
        </span>
        <strong className="line-clamp-2 overflow-hidden text-[length:var(--text-sm)] font-[number:var(--weight-medium)] leading-[1.45]">
          {issue.title}
        </strong>
        {blocked ? (
          <Badge title={t("blocked")} variant="warning">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            {t("blocked")}
          </Badge>
        ) : null}
        {fields.assignee || (fields.due && issue.dueDate) ? (
          <span className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)] text-[length:var(--text-xs)] text-fg-subtle">
            {fields.assignee && issue.assignee ? (
              <Avatar name={issue.assignee.name} size="sm" userId={issue.assignee.id} />
            ) : null}
            {fields.due && issue.dueDate ? (
              <span className={isOverdue(issue.dueDate) ? "overdue due" : "due"}>
                {formatDay(issue.dueDate)}
              </span>
            ) : null}
          </span>
        ) : null}
        {fields.labels && issue.labels.length > 0 ? (
          <span className="flex min-w-0 flex-wrap items-center gap-[var(--space-2)]">
            {issue.labels.slice(0, 2).map((label) => (
              <Badge key={label.id}>{label.name}</Badge>
            ))}
          </span>
        ) : null}
      </button>

      <button
        aria-label={`${t("moveTo")} ${issue.key}`}
        className="absolute right-[var(--space-3)] top-[var(--space-3)] flex size-6 cursor-grab items-center justify-center rounded-sm border-0 bg-transparent text-fg-subtle opacity-0 transition-[background-color,color,opacity] duration-[var(--motion-fast)] ease-[var(--ease)] hover:bg-subtle hover:text-fg focus-visible:bg-subtle focus-visible:text-fg group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100"
        type="button"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4 shrink-0" aria-hidden="true" />
      </button>

      <div className="flex justify-end px-[var(--space-2)] pb-[var(--space-2)]">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label={t("more")}
              className="flex size-[var(--control-sm)] items-center justify-center rounded-sm border-0 bg-transparent text-fg-subtle hover:bg-subtle hover:text-fg"
              type="button"
            >
              <MoreHorizontal aria-hidden="true" className="size-4 shrink-0" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{issue.key}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => onOpen(issue.id)}>
              {t("openFullPage")}
            </DropdownMenuItem>
            {issue.assignee?.id === currentUserId ? null : (
              <DropdownMenuItem onSelect={() => onAssign(issue)}>
                {t("assignedToMe")}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>{t("moveTo")}</DropdownMenuLabel>
            {statuses
              .filter((candidate) => candidate.id !== issue.status.id)
              .map((candidate) => (
                <DropdownMenuItem
                  key={candidate.id}
                  onSelect={() => void onMove(issue.id, candidate.id, null, null)}
                >
                  <span className={`dot dot--${candidate.category}`} />
                  {candidate.name}
                </DropdownMenuItem>
              ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                void navigator.clipboard?.writeText(issue.key);
              }}
            >
              {t("copyKey")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

export function TypeIcon({ type }: { type: IssueRow["type"] }) {
  if (type === "bug") {
    return <Bug className="size-4 shrink-0 issue-type issue-type--bug" aria-hidden="true" />;
  }
  if (type === "epic") {
    return <Layers className="size-4 shrink-0 issue-type issue-type--epic" aria-hidden="true" />;
  }
  if (type === "subtask") {
    return <ListTree className="size-4 shrink-0 issue-type" aria-hidden="true" />;
  }
  return <CheckSquare className="size-4 shrink-0 issue-type" aria-hidden="true" />;
}

export function priorityKey(priority: IssueRow["priority"]): string {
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
