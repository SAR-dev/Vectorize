"use client";

import { Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { ProjectMember, ProjectStatus } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";

type IssueType = "epic" | "story" | "task" | "bug" | "subtask";
type IssuePriority = "lowest" | "low" | "medium" | "high" | "highest";

export function NewIssueDialog({
  open,
  projectId,
  statuses,
  members,
  onClose,
  onCreated,
}: {
  open: boolean;
  projectId: string;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  onClose: () => void;
  onCreated: (issueId: string, open: boolean) => void;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const titleRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState<IssueType>("task");
  const [title, setTitle] = useState("");
  const [statusId, setStatusId] = useState(
    statuses.find((status) => status.isInitial)?.id ?? statuses[0]?.id ?? "",
  );
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("medium");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    setType("task");
    setTitle("");
    setStatusId(statuses.find((status) => status.isInitial)?.id ?? statuses[0]?.id ?? "");
    setAssigneeId("");
    setPriority("medium");
    setError(null);
    titleRef.current?.focus();
  }, [open, statuses]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  async function create(openAfter: boolean) {
    if (!title.trim() || pending) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const created = await trpc.issues.create.mutate({
        projectId,
        type,
        title,
        statusId: statusId || undefined,
        assigneeId: assigneeId || null,
        priority,
      });
      onClose();
      onCreated(created.id, openAfter);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the issue");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div aria-modal="true" className="modal modal--wide" role="dialog">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <h2 className="h2" style={{ margin: 0 }}>
              {t("createTitle")}
            </h2>
            <p className="sub">{t("createCopy")}</p>
          </div>
          <button
            aria-label={common("cancel")}
            className="btn btn--ghost btn--sm"
            onClick={onClose}
            type="button"
          >
            <X className="nav-icon" aria-hidden="true" />
          </button>
        </div>

        <div className="grid" style={{ marginTop: "var(--space-5)" }}>
          <label className="field" htmlFor="new-issue-type" style={{ gridColumn: "span 3" }}>
            <span className="label">{t("type")}</span>
            <select
              className="input"
              id="new-issue-type"
              onChange={(event) => setType(event.target.value as IssueType)}
              value={type}
            >
              <option value="task">{t("typeTask")}</option>
              <option value="story">{t("typeStory")}</option>
              <option value="bug">{t("typeBug")}</option>
              <option value="epic">{t("typeEpic")}</option>
              <option value="subtask">{t("typeSubtask")}</option>
            </select>
          </label>

          <label className="field" htmlFor="new-issue-title" style={{ gridColumn: "span 9" }}>
            <span className="label">{t("issueTitle")}</span>
            <input
              className="input"
              id="new-issue-title"
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) {
                  return;
                }

                if (event.key === "Enter") {
                  event.preventDefault();
                  void create(event.metaKey || event.ctrlKey);
                }
              }}
              placeholder={t("issueTitlePlaceholder")}
              ref={titleRef}
              value={title}
            />
          </label>

          <label className="field" htmlFor="new-issue-status" style={{ gridColumn: "span 4" }}>
            <span className="label">{t("status")}</span>
            <select
              className="input"
              id="new-issue-status"
              onChange={(event) => setStatusId(event.target.value)}
              value={statusId}
            >
              {statuses.map((status) => (
                <option key={status.id} value={status.id}>
                  {status.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field" htmlFor="new-issue-assignee" style={{ gridColumn: "span 4" }}>
            <span className="label">{t("assignee")}</span>
            <select
              className="input"
              id="new-issue-assignee"
              onChange={(event) => setAssigneeId(event.target.value)}
              value={assigneeId}
            >
              <option value="">{t("unassigned")}</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field" htmlFor="new-issue-priority" style={{ gridColumn: "span 4" }}>
            <span className="label">{t("priority")}</span>
            <select
              className="input"
              id="new-issue-priority"
              onChange={(event) => setPriority(event.target.value as IssuePriority)}
              value={priority}
            >
              <option value="lowest">{t("priorityLowest")}</option>
              <option value="low">{t("priorityLow")}</option>
              <option value="medium">{t("priorityMedium")}</option>
              <option value="high">{t("priorityHigh")}</option>
              <option value="highest">{t("priorityHighest")}</option>
            </select>
          </label>
        </div>

        {error ? (
          <p className="notice notice--danger" role="alert">
            {error}
          </p>
        ) : null}

        <div className="row" style={{ justifyContent: "flex-end", marginTop: "var(--space-5)" }}>
          <button className="btn" onClick={onClose} type="button">
            {common("cancel")}
          </button>
          <button
            className="btn btn--primary"
            disabled={pending || !title.trim()}
            onClick={() => void create(false)}
            type="button"
          >
            <Plus className="nav-icon" aria-hidden="true" />
            {pending ? t("creating") : t("create")}
          </button>
        </div>
      </div>
    </div>
  );
}
