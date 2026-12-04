"use client";

import { Avatar, PageHeader } from "@app/ui";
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
import { NewIssueDialog } from "../list/new-issue-dialog";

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
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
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
            <button
              className="btn btn--primary"
              onClick={() => {
                setCreateSprintId(null);
              }}
              type="button"
            >
              <Plus aria-hidden="true" className="nav-icon" />
              {t("createIssue")}
            </button>
          ) : undefined
        }
        description={project.name}
        eyebrow={t("backlogPlanning")}
        title={t("backlog")}
      />

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <p className="badge badge--success" role="status">
          {notice}
        </p>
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
                  {group.sprint ? <span className="badge">{group.sprint.state}</span> : null}
                  <span className="count-pill">{group.issues.length}</span>
                  {points > 0 ? <span className="subtle">{points} pts</span> : null}
                </div>
                <div className="row">
                  {group.sprint?.state === "planned" ? (
                    <button
                      className="btn btn--sm"
                      disabled={saving}
                      onClick={() =>
                        void run(
                          () => trpc.sprints.start.mutate({ sprintId: group.sprint?.id ?? "" }),
                          t("sprintStarted"),
                        )
                      }
                      type="button"
                    >
                      {t("startSprint")}
                    </button>
                  ) : null}
                  {group.sprint?.state === "active" ? (
                    <>
                      <select
                        aria-label={t("destination")}
                        className="input"
                        onChange={(event) => setDestination(event.target.value as Destination)}
                        value={destination}
                      >
                        <option value="backlog">{t("destinationBacklog")}</option>
                        <option value="next">{t("destinationNext")}</option>
                        <option value="new">{t("destinationNew")}</option>
                      </select>
                      <button
                        className="btn btn--primary btn--sm"
                        disabled={saving}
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
                        type="button"
                      >
                        {t("completeSprint")}
                      </button>
                    </>
                  ) : null}
                  {group.sprint && group.sprint.state !== "active" ? (
                    <button
                      className="btn btn--ghost btn--sm"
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
                      type="button"
                    >
                      <X aria-hidden="true" className="nav-icon" />
                    </button>
                  ) : null}
                </div>
              </header>

              {group.sprint?.goal || group.sprint?.startDate || group.sprint?.endDate ? (
                <div className="backlog-section-meta">
                  {group.sprint.goal ? <span>{group.sprint.goal}</span> : null}
                  {group.sprint.startDate || group.sprint.endDate ? (
                    <span className="subtle">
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
                      <GripVertical className="nav-icon" />
                    </span>
                    <TypeIcon type={issue.type} />
                    <button
                      className="backlog-title"
                      onClick={() => setSelectedIssueId(issue.id)}
                      type="button"
                    >
                      <span className="mono subtle">{issue.key}</span>
                      <span>{issue.title}</span>
                      {blockedIds.has(issue.id) ? (
                        <span className="badge badge--warning" title={t("blocked")}>
                          <AlertTriangle aria-hidden="true" className="nav-icon" />
                          {t("blocked")}
                        </span>
                      ) : null}
                    </button>
                    <span className={`badge badge--${issue.status.category}`}>
                      <span className="dot" aria-hidden="true" />
                      {issue.status.name}
                    </span>
                    {fields.assignee ? (
                      issue.assignee ? (
                        <span className="backlog-assignee">
                          <Avatar name={issue.assignee.name} size="sm" userId={issue.assignee.id} />
                          <span className="subtle">{issue.assignee.name}</span>
                        </span>
                      ) : (
                        <span className="subtle">{t("unassigned")}</span>
                      )
                    ) : (
                      <span />
                    )}
                    {fields.estimate ? (
                      <span className="subtle backlog-estimate">
                        {issue.estimate ? `${issue.estimate} pts` : "—"}
                      </span>
                    ) : (
                      <span />
                    )}
                    <select
                      aria-label={t("moveTo")}
                      className="input backlog-move"
                      disabled={saving || !canEdit}
                      onChange={(event) => void moveIssue(issue, event.target.value || null)}
                      value={issue.sprintId ?? ""}
                    >
                      <option value="">{t("backlogSection")}</option>
                      {openSprints.map((sprint) => (
                        <option key={sprint.id} value={sprint.id}>
                          {sprint.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                {group.issues.length === 0 ? (
                  <div className="backlog-empty">{t("emptySprint")}</div>
                ) : null}
              </div>

              {canEdit ? (
                <div className="backlog-section-foot">
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => setCreateSprintId(group.sprint?.id ?? "backlog")}
                    type="button"
                  >
                    <Plus aria-hidden="true" className="nav-icon" />
                    {t("createIssueHere")}
                  </button>
                  {!group.sprint ? (
                    <button
                      className="btn btn--ghost btn--sm"
                      onClick={() => setSprintFormOpen(true)}
                      type="button"
                    >
                      <Plus aria-hidden="true" className="nav-icon" />
                      {t("createSprint")}
                    </button>
                  ) : null}
                </div>
              ) : null}

              {!group.sprint && sprintFormOpen ? (
                <div className="backlog-sprint-form">
                  <input
                    className="input"
                    onChange={(event) => setSprintName(event.target.value)}
                    placeholder={t("sprintName")}
                    value={sprintName}
                  />
                  <button
                    className="btn btn--primary btn--sm"
                    disabled={saving || !sprintName.trim()}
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
                    type="button"
                  >
                    {t("createSprint")}
                  </button>
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => setSprintFormOpen(false)}
                    type="button"
                  >
                    {common("cancel")}
                  </button>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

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
