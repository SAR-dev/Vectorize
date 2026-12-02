"use client";

import { ArrowLeft, Plus } from "lucide-react";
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
import { NewIssueDialog } from "../list/new-issue-dialog";

export function BoardPage({
  project,
  statuses,
  members,
  labels,
  sprints,
  initialIssues,
}: {
  project: ProjectHeader;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  initialIssues: IssueRow[];
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const [issues, setIssues] = useState(initialIssues);
  const [scope, setScope] = useState<"active" | "all">("active");
  const [error, setError] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  const activeSprint = sprints.find((sprint) => sprint.state === "active");
  const visibleIssues =
    scope === "active" && activeSprint
      ? issues.filter((issue) => issue.sprintId === activeSprint.id)
      : issues;

  async function reload() {
    const result = await trpc.issues.list.query({
      projectId: project.id,
      limit: 100,
      order: "rank",
    });
    setIssues(result.items);
  }

  async function move(issueId: string, toStatusId: string) {
    const target = issues.filter((issue) => issue.status.id === toStatusId && issue.id !== issueId);
    const prevIssueId = target.at(-1)?.id ?? null;
    setError(null);

    try {
      await trpc.issues.move.mutate({
        issueId,
        toStatusId,
        prevIssueId,
        nextIssueId: null,
      });
      await reload();
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : "Could not move the issue");
    }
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
          <Link className="btn btn--sm" href={`/p/${project.key}/list`}>
            <ArrowLeft className="nav-icon" aria-hidden="true" />
            {t("list")}
          </Link>
          <Link className="btn btn--sm" href={`/p/${project.key}/backlog`}>
            {t("backlog")}
          </Link>
          <button className="btn btn--primary" onClick={() => setCreateOpen(true)} type="button">
            <Plus className="nav-icon" aria-hidden="true" />
            {t("createIssue")}
          </button>
        </div>
      </div>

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
            {activeSprint ? activeSprint.name : "No active sprint"}
          </button>
          <button
            aria-pressed={scope === "all"}
            className={scope === "all" ? "btn btn--primary btn--sm" : "btn btn--sm"}
            onClick={() => setScope("all")}
            type="button"
          >
            {t("list")} · {issues.length}
          </button>
        </div>
        <span className="subtle">{visibleIssues.length} issues</span>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      <div className="board">
        {statuses.map((status) => {
          const cards = visibleIssues.filter((issue) => issue.status.id === status.id);
          const estimate = cards.reduce(
            (total, issue) => total + (issue.estimate ? Number(issue.estimate) : 0),
            0,
          );

          return (
            <section className="board-column" key={status.id}>
              <header className="board-column-head">
                <span className="row" style={{ gap: "var(--space-2)" }}>
                  <span className="dot" style={{ color: status.color ?? "var(--accent)" }} />
                  <strong>{status.name}</strong>
                  <span className="badge">{cards.length}</span>
                </span>
                <span className="subtle">{estimate > 0 ? `${estimate} pts` : ""}</span>
              </header>

              <ul
                className="board-column-body"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const issueId = event.dataTransfer.getData("text/plain") || draggingId;
                  setDraggingId(null);
                  if (issueId) {
                    void move(issueId, status.id);
                  }
                }}
              >
                {cards.map((issue) => (
                  <li
                    className="board-card"
                    draggable
                    key={issue.id}
                    onDragEnd={() => setDraggingId(null)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", issue.id);
                      setDraggingId(issue.id);
                    }}
                  >
                    <button
                      className="board-card-main"
                      onClick={() => setSelectedIssueId(issue.id)}
                      type="button"
                    >
                      <span className="row" style={{ gap: "var(--space-2)" }}>
                        <span className="mono subtle">{issue.key}</span>
                        <span className="badge">{t(priorityKey(issue.priority))}</span>
                      </span>
                      <strong className="board-card-title">{issue.title}</strong>
                      <span className="row" style={{ gap: "var(--space-2)" }}>
                        <span className="subtle">{issue.assignee?.name ?? t("unassigned")}</span>
                        {issue.dueDate ? (
                          <span className={isOverdue(issue.dueDate) ? "overdue" : "subtle"}>
                            {issue.dueDate}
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
                    <label className="board-move">
                      <span className="visually-hidden">{t("status")}</span>
                      <select
                        className="input"
                        onChange={(event) => void move(issue.id, event.target.value)}
                        value=""
                      >
                        <option value="">{common("save")}…</option>
                        {statuses
                          .filter((candidate) => candidate.id !== status.id)
                          .map((candidate) => (
                            <option key={candidate.id} value={candidate.id}>
                              {candidate.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  </li>
                ))}

                {cards.length === 0 ? (
                  <li className="subtle board-empty">{t("noIssues")}</li>
                ) : null}
              </ul>
            </section>
          );
        })}
      </div>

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

function priorityKey(priority: IssueRow["priority"]): string {
  return `priority${priority.charAt(0).toUpperCase()}${priority.slice(1)}`;
}

function isOverdue(value: string): boolean {
  return new Date(`${value}T23:59:59`).getTime() < Date.now();
}
