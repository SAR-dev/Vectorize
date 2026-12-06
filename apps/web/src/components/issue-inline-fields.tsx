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
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { IssueRow, ProjectMember, ProjectSprint } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import type { AllowedTransitionRow } from "@/lib/use-issue-detail";

const PRIORITIES = ["highest", "high", "medium", "low", "lowest"] as const;

function priorityLabelKey(priority: IssueRow["priority"]): string {
  return `priority${priority.charAt(0).toUpperCase()}${priority.slice(1)}`;
}

function statusVariant(category: string): "todo" | "in-progress" | "done" {
  if (category === "done") {
    return "done";
  }

  if (category === "in_progress") {
    return "in-progress";
  }

  return "todo";
}

export function IssueStatusBadge({
  status,
  size = "sm",
}: {
  status: { name: string; category: string };
  size?: "sm" | "md";
}) {
  return (
    <Badge size={size} variant={statusVariant(status.category)}>
      <span aria-hidden="true" className={`status-dot status-dot--${status.category}`} />
      {status.name}
    </Badge>
  );
}

export function PriorityMark({
  priority,
  label,
}: {
  priority: IssueRow["priority"];
  label: string;
}) {
  return (
    <span
      aria-label={label}
      className={cn("priority-mark", `priority-mark--${priority}`)}
      role="img"
    />
  );
}

export function StatusMenu({
  issue,
  canEdit,
  onChange,
}: {
  issue: IssueRow;
  canEdit: boolean;
  onChange: (statusId: string) => void;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<AllowedTransitionRow[] | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    let cancelled = false;
    setOptions(null);

    void trpc.issues.transitions
      .query({ issueId: issue.id })
      .then((rows) => {
        if (!cancelled) {
          setOptions(rows);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOptions([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, issue.id]);

  return (
    <DropdownMenu onOpenChange={setOpen} open={open}>
      <DropdownMenuTrigger asChild disabled={!canEdit}>
        <Button
          aria-label={`${t("status")} ${issue.status.name} (${issue.key})`}
          className="h-auto w-full justify-start p-0 hover:bg-transparent"
          size="sm"
          variant="ghost"
        >
          <IssueStatusBadge status={issue.status} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[12rem]">
        <DropdownMenuLabel>{t("status")}</DropdownMenuLabel>
        {options === null ? (
          <DropdownMenuItem disabled>{common("loading")}</DropdownMenuItem>
        ) : options.length === 0 ? (
          <DropdownMenuItem disabled>{t("none")}</DropdownMenuItem>
        ) : (
          options.map((status) => (
            <DropdownMenuItem key={status.id} onSelect={() => onChange(status.id)}>
              <span className={`status-dot status-dot--${status.category}`} />
              {status.name}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AssigneeMenu({
  issue,
  members,
  canEdit,
  onChange,
}: {
  issue: IssueRow;
  members: ProjectMember[];
  canEdit: boolean;
  onChange: (assigneeId: string | null) => void;
}) {
  const t = useTranslations("issues");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={!canEdit}>
        <Button
          className="h-auto w-full justify-start gap-[var(--space-2)] px-[var(--space-1)]"
          size="sm"
          variant="ghost"
        >
          <span className="sr-only">
            {t("assignee")} {issue.assignee?.name ?? t("unassigned")} ({issue.key}){" "}
          </span>
          {issue.assignee ? (
            <>
              <Avatar
                aria-hidden="true"
                name={issue.assignee.name}
                size="xs"
                userId={issue.assignee.id}
              />
              <span aria-hidden="true" className="truncate">
                {issue.assignee.name}
              </span>
            </>
          ) : (
            <span aria-hidden="true" className="text-fg-subtle">
              {t("unassigned")}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[12rem]">
        <DropdownMenuLabel>{t("assignee")}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => onChange(null)}>{t("unassigned")}</DropdownMenuItem>
        <DropdownMenuSeparator />
        {members.map((member) => (
          <DropdownMenuItem key={member.id} onSelect={() => onChange(member.id)}>
            <Avatar name={member.name} size="xs" userId={member.id} />
            <span className="truncate">{member.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PriorityMenu({
  issue,
  canEdit,
  onChange,
}: {
  issue: IssueRow;
  canEdit: boolean;
  onChange: (priority: IssueRow["priority"]) => void;
}) {
  const t = useTranslations("issues");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={!canEdit}>
        <Button
          aria-label={`${t("priority")} ${t(priorityLabelKey(issue.priority))} (${issue.key})`}
          className="h-auto w-full justify-start gap-[var(--space-2)] px-[var(--space-1)]"
          size="sm"
          variant="ghost"
        >
          <PriorityMark label={t(priorityLabelKey(issue.priority))} priority={issue.priority} />
          <span className="truncate">{t(priorityLabelKey(issue.priority))}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[10rem]">
        <DropdownMenuLabel>{t("priority")}</DropdownMenuLabel>
        {PRIORITIES.map((priority) => (
          <DropdownMenuItem key={priority} onSelect={() => onChange(priority)}>
            <PriorityMark label={t(priorityLabelKey(priority))} priority={priority} />
            {t(priorityLabelKey(priority))}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SprintMenu({
  sprintId,
  sprints,
  canEdit,
  disabled,
  onChange,
}: {
  sprintId: string | null;
  sprints: ProjectSprint[];
  canEdit: boolean;
  disabled?: boolean;
  onChange: (sprintId: string | null) => void;
}) {
  const t = useTranslations("issues");
  const current = sprints.find((sprint) => sprint.id === sprintId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={!canEdit || disabled}>
        <Button
          aria-label={`${t("moveTo")} ${current?.name ?? t("backlogSection")}`}
          className="h-auto w-full justify-between px-[var(--space-2)]"
          size="sm"
          variant="ghost"
        >
          <span className="truncate">{current?.name ?? t("backlogSection")}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[12rem]">
        <DropdownMenuLabel>{t("moveTo")}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => onChange(null)}>{t("backlogSection")}</DropdownMenuItem>
        <DropdownMenuSeparator />
        {sprints.map((sprint) => (
          <DropdownMenuItem key={sprint.id} onSelect={() => onChange(sprint.id)}>
            {sprint.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
