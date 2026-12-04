"use client";

import { Avatar } from "@app/ui";
import { AlertTriangle, Bug, CheckSquare, Layers, ListTree, Plus } from "lucide-react";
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
import { IssueDetailPanel } from "../list/issue-detail-panel";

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
  const [issues, setIssues] = useState(initialIssues);
  const [cursor, setCursor] = useState(initialCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sprints, setSprints] = useState(initialSprints);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [sprintName, setSprintName] = useState("");
  const [destination, setDestination] = useState<Destination>("backlog");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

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
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent mono">{project.key}</span>
            <h1 className="h1">{t("backlog")}</h1>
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
        <Link className="tab" aria-current="page" href={`/p/${project.key}/backlog`}>
          {t("backlog")}
        </Link>
        <Link className="tab" href={`/p/${project.key}/timeline`}>
          {t("timeline")}
        </Link>
      </nav>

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

      {canEdit ? (
        <div className="row" style={{ marginBottom: "var(--space-5)" }}>
          <input
            className="input"
            onChange={(event) => setSprintName(event.target.value)}
            placeholder={t("sprintName")}
            value={sprintName}
          />
          <button
            className="btn btn--primary"
            disabled={saving || !sprintName.trim()}
            onClick={() =>
              void run(async () => {
                await trpc.sprints.create.mutate({
                  projectId: project.id,
                  name: sprintName,
                });
                setSprintName("");
              }, t("sprintCreated"))
            }
            type="button"
          >
            <Plus className="nav-icon" aria-hidden="true" />
            {t("createSprint")}
          </button>
        </div>
      ) : null}

      <div className="stack" style={{ gap: "var(--space-6)" }}>
        {grouped.map((group) => (
          <section className="card card--wide" key={group.id}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <div className="row">
                  <h2 className="card-title">{group.name}</h2>
                  {group.sprint ? <span className="badge">{group.sprint.state}</span> : null}
                  <span className="badge">{group.issues.length}</span>
                </div>
                {group.sprint?.goal ? <p className="card-copy">{group.sprint.goal}</p> : null}
                {group.sprint?.startDate || group.sprint?.endDate ? (
                  <p className="subtle">
                    {group.sprint.startDate ?? "…"} → {group.sprint.endDate ?? "…"}
                  </p>
                ) : null}
              </div>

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
                <div className="row">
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
                </div>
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
                  {t("deleteSprint")}
                </button>
              ) : null}
            </div>

            <div className="stack" style={{ marginTop: "var(--space-4)" }}>
              {group.issues.map((issue) => (
                <div className="backlog-row" key={issue.id}>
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
                        <AlertTriangle className="nav-icon" aria-hidden="true" />
                        {t("blocked")}
                      </span>
                    ) : null}
                    <span className={`badge badge--${issue.status.category}`}>
                      <span className="dot" aria-hidden="true" />
                      {issue.status.name}
                    </span>
                  </button>
                  {issue.assignee ? (
                    <span className="row" style={{ gap: "var(--space-2)" }}>
                      <Avatar name={issue.assignee.name} size="sm" userId={issue.assignee.id} />
                      <span className="subtle">{issue.assignee.name}</span>
                    </span>
                  ) : (
                    <span className="subtle">{t("unassigned")}</span>
                  )}
                  <span className="subtle">{issue.estimate ? `${issue.estimate} pts` : "—"}</span>
                  <label className="board-move">
                    <span className="visually-hidden">{t("moveTo")}</span>
                    <select
                      className="input"
                      disabled={saving}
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
                  </label>
                </div>
              ))}

              {group.issues.length === 0 ? <p className="subtle">{t("noIssues")}</p> : null}
            </div>
          </section>
        ))}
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
