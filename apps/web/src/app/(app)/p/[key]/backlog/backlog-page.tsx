"use client";

import { Avatar, Badge, Button, Input, PageHeader, Select } from "@app/ui";
import {
  AlertTriangle,
  Bug,
  CheckSquare,
  GripVertical,
  Layers,
  ListTree,
  Plus,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { IssueStatusBadge, SprintMenu } from "@/components/issue-inline-fields";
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
import { IssueDetailPanel } from "../list/issue-detail-panel";
import "./backlog.css";

type Destination = "backlog" | "next" | "new";

type BacklogCursor =
  | { kind: "rank"; rank: string; id: string }
  | { kind: "updated"; updatedAt: string; id: string }
  | null;

export function BacklogPage({
  project,
  statuses,
  members,
  labels,
  sprints: initialSprints,
  initialIssues,
  initialCursor,
  initialIssueId,
  canComment,
  canEdit,
}: {
  project: ProjectHeader;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  initialIssues: IssueRow[];
  initialCursor: BacklogCursor;
  initialIssueId?: string | null;
  canComment: boolean;
  canEdit: boolean;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const { fields } = useCardFields();
  const [issues, setIssues] = useState(initialIssues);
  const [cursor, setCursor] = useState(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sprints, setSprints] = useState(initialSprints);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [sprintName, setSprintName] = useState("");
  const [sprintFormOpen, setSprintFormOpen] = useState(false);
  const [destination, setDestination] = useState<Destination>("backlog");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(initialIssueId ?? null);
  const [createSprintId, setCreateSprintId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const openSprints = sprints.filter((sprint) => sprint.state !== "closed");
  const visibleIssues = issues.filter(
    (issue) => !issue.sprintId || openSprints.some((sprint) => sprint.id === issue.sprintId),
  );

  async function reload() {
    const [nextSprints, nextIssues, links] = await Promise.all([
      trpc.projects.sprints.query({ projectId: project.id }),
      trpc.issues.list.query({ projectId: project.id, limit: 100, order: "rank" }),
      trpc.issues.timelineLinks.query({ projectId: project.id }),
    ]);
    setSprints(nextSprints);
    setIssues(nextIssues.items);
    setCursor(nextIssues.nextCursor);
    setBlockedIds(new Set(links.map((link) => link.targetId)));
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

  async function run(action: () => Promise<unknown>, message: string) {
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      await action();
      await reload();
      setNotice(message);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not update the sprint");
    } finally {
      setSaving(false);
    }
  }

  async function moveIssue(issue: IssueRow, sprintId: string | null) {
    await run(
      () =>
        trpc.issues.update.mutate({
          issueId: issue.id,
          version: issue.version,
          sprintId,
        }),
      t("saved"),
    );
  }

  async function reorderIssue(issueId: string, targetId: string, sprintId: string | null) {
    const target = issues.find((issue) => issue.id === targetId);
    const dragged = issues.find((issue) => issue.id === issueId);
    if (!target || !dragged) {
      return;
    }

    const section = issues.filter(
      (issue) => (issue.sprintId ?? null) === sprintId && issue.id !== issueId,
    );
    const targetIndex = section.findIndex((issue) => issue.id === targetId);
    const previous = targetIndex > 0 ? section[targetIndex - 1] : null;

    setSaving(true);
    setError(null);
    try {
      if ((dragged.sprintId ?? null) !== sprintId) {
        await trpc.issues.update.mutate({
          issueId,
          version: dragged.version,
          sprintId,
        });
      }
      await trpc.issues.move.mutate({
        issueId,
        toStatusId: target.status.id,
        prevIssueId: previous?.id ?? null,
        nextIssueId: target.id,
      });
      await reload();
      setNotice(t("saved"));
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : t("updateFailed"));
    } finally {
      setSaving(false);
    }
  }

  const grouped = [
    ...openSprints.map((sprint) => ({
      id: sprint.id,
      name: sprint.name,
      sprint,
      issues: visibleIssues.filter((issue) => issue.sprintId === sprint.id),
    })),
    {
      id: "backlog",
      name: t("backlogSection"),
      sprint: null,
      issues: visibleIssues.filter((issue) => !issue.sprintId),
    },
  ];

  return (
    <>
      <PageHeader
        actions={
          canEdit ? (
            <Button
              onClick={() => {
                setCreateSprintId(null);
              }}
              type="button"
              variant="primary"
            >
              <Plus aria-hidden="true" className="size-4 shrink-0" />
              {t("createIssue")}
            </Button>
          ) : undefined
        }
        eyebrow={`${project.key} · ${project.name}`}
        title={t("backlog")}
      />

      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <Badge className="mb-[var(--space-4)]" role="status" variant="success">
          {notice}
        </Badge>
      ) : null}

      <div className="backlog-board">
        {grouped.map((group) => {
          const points = group.issues.reduce(
            (total, issue) => total + (issue.estimate ? Number(issue.estimate) : 0),
            0,
          );
          return (
            // biome-ignore lint/a11y/noStaticElementInteractions: the section is a drag target.
            <section
              className="backlog-section"
              key={group.id}
              onDragOver={(event) => {
                if (canEdit) {
                  event.preventDefault();
                }
              }}
              onDrop={(event) => {
                const issueId = event.dataTransfer.getData("text/issue-id");
                const dragged = issues.find((issue) => issue.id === issueId);
                if (dragged && canEdit) {
                  event.preventDefault();
                  void moveIssue(dragged, group.sprint?.id ?? null);
                  setDraggingId(null);
                }
              }}
            >
              <header className="backlog-section-head">
                <div className="backlog-section-title">
                  <span
                    className={`status-dot status-dot--${group.sprint?.state === "active" ? "in_progress" : "todo"}`}
                  />
                  <h2>{group.name}</h2>
                  {group.sprint ? <Badge>{group.sprint.state}</Badge> : null}
                  <Badge>{group.issues.length}</Badge>
                  {points > 0 ? <span className="text-fg-subtle">{points} pts</span> : null}
                </div>
                <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                  {group.sprint?.state === "planned" ? (
                    <Button
                      disabled={saving}
                      onClick={() =>
                        void run(
                          () => trpc.sprints.start.mutate({ sprintId: group.sprint?.id ?? "" }),
                          t("sprintStarted"),
                        )
                      }
                      size="sm"
                      type="button"
                      variant="secondary"
                    >
                      {t("startSprint")}
                    </Button>
                  ) : null}
                  {group.sprint?.state === "active" ? (
                    <>
                      <Select
                        aria-label={t("destination")}
                        className="w-auto"
                        onChange={(event) => setDestination(event.target.value as Destination)}
                        value={destination}
                      >
                        <option value="backlog">{t("destinationBacklog")}</option>
                        <option value="next">{t("destinationNext")}</option>
                        <option value="new">{t("destinationNew")}</option>
                      </Select>
                      <Button
                        disabled={saving}
                        size="sm"
                        type="button"
                        variant="primary"
                        onClick={() =>
                          void run(
                            () =>
                              trpc.sprints.complete.mutate({
                                sprintId: group.sprint?.id ?? "",
                                destination,
                              }),
                            t("sprintCompleted"),
                          )
                        }
                      >
                        {t("completeSprint")}
                      </Button>
                    </>
                  ) : null}
                  {group.sprint && group.sprint.state !== "active" ? (
                    <Button
                      disabled={saving}
                      onClick={() => {
                        if (!window.confirm(t("confirmDeleteSprint"))) {
                          return;
                        }
                        void run(
                          () => trpc.sprints.delete.mutate({ sprintId: group.sprint?.id ?? "" }),
                          t("saved"),
                        );
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <X aria-hidden="true" className="size-4 shrink-0" />
                    </Button>
                  ) : null}
                </div>
              </header>

              {group.sprint?.goal || group.sprint?.startDate || group.sprint?.endDate ? (
                <div className="backlog-section-meta">
                  {group.sprint.goal ? <span>{group.sprint.goal}</span> : null}
                  {group.sprint.startDate || group.sprint.endDate ? (
                    <span className="text-fg-subtle">
                      {group.sprint.startDate ?? "…"} → {group.sprint.endDate ?? "…"}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="backlog-list">
                {group.issues.map((issue) => (
                  // biome-ignore lint/a11y/noStaticElementInteractions: the row is draggable and a drop target.
                  <div
                    className={
                      draggingId === issue.id ? "backlog-row backlog-row--dragging" : "backlog-row"
                    }
                    draggable={canEdit && !saving}
                    key={issue.id}
                    onDragEnd={() => setDraggingId(null)}
                    onDragOver={(event) => canEdit && event.preventDefault()}
                    onDragStart={(event) => {
                      if (!canEdit) {
                        return;
                      }
                      setDraggingId(issue.id);
                      event.dataTransfer.setData("text/issue-id", issue.id);
                    }}
                    onDrop={(event) => {
                      const issueId = event.dataTransfer.getData("text/issue-id");
                      if (issueId && issueId !== issue.id && canEdit) {
                        event.preventDefault();
                        event.stopPropagation();
                        void reorderIssue(issueId, issue.id, group.sprint?.id ?? null);
                        setDraggingId(null);
                      }
                    }}
                  >
                    <span aria-hidden="true" className="backlog-grip">
                      <GripVertical className="size-4 shrink-0" />
                    </span>
                    <TypeIcon type={issue.type} />
                    <button
                      className="backlog-title"
                      onClick={() => setSelectedIssueId(issue.id)}
                      type="button"
                    >
                      <span className="font-[family-name:var(--font-mono)] whitespace-nowrap text-fg-subtle">
                        {issue.key}
                      </span>
                      <span>{issue.title}</span>
                      {blockedIds.has(issue.id) ? (
                        <Badge title={t("blocked")} variant="warning">
                          <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
                          {t("blocked")}
                        </Badge>
                      ) : null}
                    </button>
                    <IssueStatusBadge status={issue.status} />
                    {fields.assignee ? (
                      <span className="backlog-assignee">
                        {issue.assignee ? (
                          <Avatar name={issue.assignee.name} size="sm" userId={issue.assignee.id} />
                        ) : (
                          <span className="truncate text-fg-subtle">—</span>
                        )}
                      </span>
                    ) : (
                      <span />
                    )}
                    {fields.estimate ? (
                      <span
                        className="text-fg-subtle backlog-estimate max-[720px]:col-start-2"
                        title={t("estimate")}
                      >
                        {issue.estimate ?? "—"}
                      </span>
                    ) : (
                      <span />
                    )}
                    <SprintMenu
                      canEdit={canEdit}
                      disabled={saving}
                      onChange={(sprintId) => void moveIssue(issue, sprintId)}
                      sprintId={issue.sprintId ?? null}
                      sprints={openSprints}
                    />
                  </div>
                ))}

                {group.issues.length === 0 ? (
                  <div className="backlog-empty">{t("emptySprint")}</div>
                ) : null}
              </div>

              {canEdit ? (
                <div className="backlog-section-foot">
                  <Button
                    onClick={() => setCreateSprintId(group.sprint?.id ?? "backlog")}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <Plus aria-hidden="true" className="size-4 shrink-0" />
                    {t("createIssueHere")}
                  </Button>
                  {!group.sprint ? (
                    <Button
                      onClick={() => setSprintFormOpen(true)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      <Plus aria-hidden="true" className="size-4 shrink-0" />
                      {t("createSprint")}
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {!group.sprint && sprintFormOpen ? (
                <div className="backlog-sprint-form">
                  <Input
                    className="w-[min(100%,280px)] h-[var(--control-sm)] text-[length:var(--text-xs)]"
                    onChange={(event) => setSprintName(event.target.value)}
                    placeholder={t("sprintName")}
                    value={sprintName}
                  />
                  <Button
                    disabled={saving || !sprintName.trim()}
                    size="sm"
                    type="button"
                    variant="primary"
                    onClick={() =>
                      void run(async () => {
                        await trpc.sprints.create.mutate({
                          projectId: project.id,
                          name: sprintName,
                        });
                        setSprintName("");
                        setSprintFormOpen(false);
                      }, t("sprintCreated"))
                    }
                  >
                    {t("createSprint")}
                  </Button>
                  <Button
                    onClick={() => setSprintFormOpen(false)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {common("cancel")}
                  </Button>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      {cursor ? (
        <div
          className="flex flex-wrap items-center gap-[var(--space-3)]"
          style={{ justifyContent: "center", marginTop: "var(--space-5)" }}
        >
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
        initialSprintId={createSprintId === "backlog" ? null : createSprintId}
        members={members}
        onClose={() => setCreateSprintId(null)}
        onCreated={() => {
          void reload();
          setCreateSprintId(null);
        }}
        open={createSprintId !== null}
        projectId={project.id}
        statuses={statuses}
      />

      {selectedIssueId ? (
        <IssueDetailPanel
          canComment={canComment}
          canEdit={canEdit}
          from="backlog"
          issueId={selectedIssueId}
          key={selectedIssueId}
          labels={labels}
          members={members}
          onChanged={() => void reload()}
          onClose={() => setSelectedIssueId(null)}
          returnTo={`/p/${project.key}/backlog?issue=${selectedIssueId}`}
          sprints={sprints}
          statuses={statuses}
        />
      ) : null}
    </>
  );
}

function TypeIcon({ type }: { type: IssueRow["type"] }) {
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
