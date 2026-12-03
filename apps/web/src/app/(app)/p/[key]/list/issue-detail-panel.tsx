"use client";

import type { JSONContent } from "@app/editor";
import { Avatar } from "@app/ui";
import { TRPCClientError } from "@trpc/client";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  BellOff,
  Bug,
  CheckSquare,
  Layers,
  Link2,
  ListTree,
  Trash2,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { RichContent } from "@/components/rich-content";
import { RichEditor } from "@/components/rich-editor";
import type {
  IssueDetail,
  IssueEvent,
  ProjectLabel,
  ProjectMember,
  ProjectSprint,
  ProjectStatus,
} from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";

type IssueType = IssueDetail["type"];
type IssuePriority = IssueDetail["priority"];
type LinkType = "blocks" | "relates" | "duplicates";

type AttachmentRow = {
  id: string;
  filename: string;
  mime: string;
  size: number;
  createdAt: Date;
};

type CommentRow = {
  id: string;
  parentCommentId: string | null;
  authorId: string | null;
  authorName: string | null;
  authorEmail: string | null;
  bodyText: string;
  body: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  edited: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

type Patch = {
  title?: string;
  body?: Record<string, unknown> | null;
  bodyText?: string;
  assigneeId?: string | null;
  priority?: IssuePriority;
  estimate?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  sprintId?: string | null;
  labelIds?: string[];
};

function isConflict(error: unknown): boolean {
  return error instanceof TRPCClientError && error.data?.code === "CONFLICT";
}

export function IssueDetailPanel({
  issueId,
  statuses,
  members,
  labels,
  sprints,
  onClose,
  onChanged,
}: {
  issueId: string;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const [detail, setDetail] = useState<IssueDetail | null>(null);
  const [events, setEvents] = useState<IssueEvent[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [watchState, setWatchState] = useState(false);
  const [tab, setTab] = useState<"comments" | "activity" | "all">("comments");
  const [commentText, setCommentText] = useState("");
  const [commentBody, setCommentBody] = useState<JSONContent | null>(null);
  const [composerKey, setComposerKey] = useState(0);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [descriptionDoc, setDescriptionDoc] = useState<JSONContent | null>(null);
  const descriptionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [estimate, setEstimate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [linkKey, setLinkKey] = useState("");
  const [linkType, setLinkType] = useState<LinkType>("relates");
  const [labelOptions, setLabelOptions] = useState(labels);
  const [newLabel, setNewLabel] = useState("");
  const preservedDraft = useRef<{
    title: string;
    description: string;
    descriptionDoc: JSONContent | null;
    estimate: string;
    startDate: string;
    dueDate: string;
  } | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reloadKey intentionally retriggers the fetch.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);

      try {
        const [nextDetail, nextEvents, nextComments, nextWatch, nextAttachments] =
          await Promise.all([
            trpc.issues.get.query({ issueId }),
            trpc.issues.events.query({ issueId }),
            trpc.comments.list.query({ issueId }),
            trpc.comments.watchState.query({ issueId }),
            trpc.attachments.list.query({ issueId }),
          ]);

        if (cancelled) {
          return;
        }

        setDetail(nextDetail);
        setEvents(nextEvents);
        setComments(nextComments);
        setWatchState(nextWatch);
        setAttachments(
          nextAttachments.map((attachment) => ({
            ...attachment,
            createdAt: new Date(attachment.createdAt),
          })),
        );

        const draft = preservedDraft.current;
        preservedDraft.current = null;
        setTitle(draft?.title ?? nextDetail.title);
        setDescription(draft?.description ?? nextDetail.bodyText);
        setDescriptionDoc(draft?.descriptionDoc ?? (nextDetail.body as JSONContent | null) ?? null);
        setEstimate(draft?.estimate ?? nextDetail.estimate ?? "");
        setStartDate(draft?.startDate ?? nextDetail.startDate ?? "");
        setDueDate(draft?.dueDate ?? nextDetail.dueDate ?? "");

        if (draft) {
          setConflict(false);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Could not load the issue");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [issueId, reloadKey]);

  useEffect(() => {
    setLabelOptions(labels);
  }, [labels]);

  useEffect(
    () => () => {
      if (descriptionTimer.current) {
        clearTimeout(descriptionTimer.current);
      }
    },
    [],
  );

  async function uploadFile(file: File) {
    setSaving(true);
    setError(null);

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("issueId", issueId);
      const response = await fetch("/api/files/upload", { method: "POST", body: form });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not upload the file");
      }

      setNotice(t("saved"));
      setReloadKey((key) => key + 1);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload the file");
    } finally {
      setSaving(false);
    }
  }

  async function addComment(doc?: JSONContent, text?: string) {
    const bodyText = (text ?? commentText).trim();

    if (!bodyText || saving) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await trpc.comments.create.mutate({
        issueId,
        bodyText,
        body: doc ?? commentBody,
        parentCommentId: replyTo,
      });
      setCommentText("");
      setCommentBody(null);
      setReplyTo(null);
      setComposerKey((key) => key + 1);
      setNotice(t("commentSaved"));
      setReloadKey((key) => key + 1);
    } catch (commentError) {
      setError(commentError instanceof Error ? commentError.message : "Could not add the comment");
    } finally {
      setSaving(false);
    }
  }

  async function toggleWatch() {
    setSaving(true);
    setError(null);

    try {
      const next = !watchState;
      await trpc.comments.watch.mutate({ issueId, watching: next });
      setWatchState(next);
    } catch (watchError) {
      setError(watchError instanceof Error ? watchError.message : "Could not update watching");
    } finally {
      setSaving(false);
    }
  }

  async function saveComment(commentId: string) {
    if (!editingText.trim()) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await trpc.comments.update.mutate({ commentId, bodyText: editingText });
      setEditingComment(null);
      setEditingText("");
      setReloadKey((key) => key + 1);
    } catch (commentError) {
      setError(commentError instanceof Error ? commentError.message : "Could not edit the comment");
    } finally {
      setSaving(false);
    }
  }

  async function removeComment(commentId: string) {
    setSaving(true);
    setError(null);

    try {
      await trpc.comments.delete.mutate({ commentId });
      setNotice(t("commentDeletedNotice"));
      setReloadKey((key) => key + 1);
    } catch (commentError) {
      setError(
        commentError instanceof Error ? commentError.message : "Could not delete the comment",
      );
    } finally {
      setSaving(false);
    }
  }

  async function addLabel() {
    if (!detail || !newLabel.trim()) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const created = await trpc.projects.createLabel.mutate({
        projectId: detail.project.id,
        name: newLabel.trim(),
      });

      setLabelOptions((current) => [...current, created]);
      setNewLabel("");
      await save({
        labelIds: [...detail.labels.map((label) => label.id), created.id],
      });
      setReloadKey((key) => key + 1);
    } catch (labelError) {
      setError(labelError instanceof Error ? labelError.message : "Could not create the label");
    } finally {
      setSaving(false);
    }
  }

  async function removeLabel(labelId: string) {
    setSaving(true);
    setError(null);

    try {
      await trpc.projects.deleteLabel.mutate({ labelId });
      setLabelOptions((current) => current.filter((label) => label.id !== labelId));
      setReloadKey((key) => key + 1);
      onChanged();
    } catch (labelError) {
      setError(labelError instanceof Error ? labelError.message : "Could not delete the label");
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function save(patch: Patch) {
    if (!detail || saving) {
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const result = await trpc.issues.update.mutate({
        issueId: detail.id,
        version: detail.version,
        ...patch,
      });

      setDetail((current) =>
        current
          ? {
              ...current,
              ...patch,
              version: result.version,
              updatedAt: result.updatedAt,
            }
          : current,
      );
      setConflict(false);
      setNotice(t("saved"));
      onChanged();
    } catch (saveError) {
      if (isConflict(saveError)) {
        setConflict(true);
      } else {
        setError(saveError instanceof Error ? saveError.message : "Could not save the issue");
      }
    } finally {
      setSaving(false);
    }
  }

  async function transition(statusId: string) {
    if (!detail || statusId === detail.status.id) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await trpc.issues.transition.mutate({ issueId: detail.id, toStatusId: statusId });
      setReloadKey((key) => key + 1);
      onChanged();
    } catch (transitionError) {
      setError(
        transitionError instanceof Error ? transitionError.message : "Could not move the issue",
      );
    } finally {
      setSaving(false);
    }
  }

  async function addLink() {
    if (!detail || !linkKey.trim()) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const target = await trpc.issues.get.query({ issueKey: linkKey.trim() });
      await trpc.issues.addLink.mutate({
        sourceIssueId: detail.id,
        targetIssueId: target.id,
        type: linkType,
      });
      setLinkKey("");
      setNotice(t("linkAdded"));
      setReloadKey((key) => key + 1);
      onChanged();
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : t("invalidKey"));
    } finally {
      setSaving(false);
    }
  }

  async function removeLink(linkId: string) {
    setSaving(true);
    setError(null);

    try {
      await trpc.issues.removeLink.mutate({ linkId });
      setNotice(t("linkRemoved"));
      setReloadKey((key) => key + 1);
      onChanged();
    } catch (linkError) {
      setError(linkError instanceof Error ? linkError.message : "Could not remove the link");
    } finally {
      setSaving(false);
    }
  }

  async function removeIssue() {
    if (!detail) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await trpc.issues.remove.mutate({ issueId: detail.id });
      onChanged();
      onClose();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not delete the issue");
    } finally {
      setSaving(false);
    }
  }

  const blockedBy = detail?.links.filter(
    (link) => link.type === "blocks" && link.direction === "incoming",
  );

  return (
    <div className="panel-backdrop" role="presentation">
      <aside aria-modal="true" className="side-panel" role="dialog">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="mono subtle">{detail?.key ?? "…"}</span>
          <div className="row">
            <button
              className="btn btn--ghost btn--sm"
              disabled={saving}
              onClick={() => void toggleWatch()}
              type="button"
            >
              {watchState ? (
                <BellOff className="nav-icon" aria-hidden="true" />
              ) : (
                <Bell className="nav-icon" aria-hidden="true" />
              )}
              {watchState ? t("unwatch") : t("watch")}
            </button>
            <button
              aria-label={common("cancel")}
              className="btn btn--ghost btn--sm"
              onClick={onClose}
              type="button"
            >
              <X className="nav-icon" aria-hidden="true" />
            </button>
          </div>
        </div>

        {loading ? <p className="card-copy">{common("loading")}</p> : null}

        {detail ? (
          <>
            <div className="issue-head">
              <TypeIcon type={detail.type} />
              <input
                aria-label={t("title")}
                className="issue-title-input"
                disabled={saving}
                onBlur={() => {
                  if (title.trim() && title !== detail.title) {
                    void save({ title });
                  }
                }}
                onChange={(event) => setTitle(event.target.value)}
                value={title}
              />
              <span className={`badge badge--${detail.status.category}`}>
                <span className="dot" aria-hidden="true" />
                {detail.status.name}
              </span>
            </div>

            {conflict ? (
              <div className="notice notice--danger" role="alert">
                <strong>{t("conflict")}</strong>
                <p style={{ margin: "var(--space-2) 0" }}>{t("conflictCopy")}</p>
                <button
                  className="btn btn--sm"
                  onClick={() => {
                    preservedDraft.current = {
                      title,
                      description,
                      descriptionDoc,
                      estimate,
                      startDate,
                      dueDate,
                    };
                    setNotice(t("draftPreserved"));
                    setReloadKey((key) => key + 1);
                  }}
                  type="button"
                >
                  {t("refresh")}
                </button>
              </div>
            ) : null}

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

            <div className="detail-grid">
              <label className="field" htmlFor="detail-status">
                <span className="label">{t("status")}</span>
                <select
                  className="input"
                  disabled={saving}
                  id="detail-status"
                  onChange={(event) => void transition(event.target.value)}
                  value={detail.status.id}
                >
                  {statuses.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field" htmlFor="detail-assignee">
                <span className="label">{t("assignee")}</span>
                <select
                  className="input"
                  disabled={saving}
                  id="detail-assignee"
                  onChange={(event) => void save({ assigneeId: event.target.value || null })}
                  value={detail.assignee?.id ?? ""}
                >
                  <option value="">{t("unassigned")}</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field" htmlFor="detail-priority">
                <span className="label">{t("priority")}</span>
                <select
                  className="input"
                  disabled={saving}
                  id="detail-priority"
                  onChange={(event) => void save({ priority: event.target.value as IssuePriority })}
                  value={detail.priority}
                >
                  <option value="lowest">{t("priorityLowest")}</option>
                  <option value="low">{t("priorityLow")}</option>
                  <option value="medium">{t("priorityMedium")}</option>
                  <option value="high">{t("priorityHigh")}</option>
                  <option value="highest">{t("priorityHighest")}</option>
                </select>
              </label>

              <label className="field" htmlFor="detail-estimate">
                <span className="label">{t("estimate")}</span>
                <input
                  className="input"
                  disabled={saving}
                  id="detail-estimate"
                  inputMode="decimal"
                  onBlur={() => {
                    const next = estimate.trim();
                    if (next !== (detail.estimate ?? "")) {
                      void save({ estimate: next || null });
                    }
                  }}
                  onChange={(event) => setEstimate(event.target.value)}
                  value={estimate}
                />
              </label>

              <label className="field" htmlFor="detail-start">
                <span className="label">{t("startDate")}</span>
                <input
                  className="input"
                  disabled={saving}
                  id="detail-start"
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    void save({ startDate: event.target.value || null });
                  }}
                  type="date"
                  value={startDate}
                />
              </label>

              <label className="field" htmlFor="detail-due">
                <span className="label">{t("dueDate")}</span>
                <input
                  className="input"
                  disabled={saving}
                  id="detail-due"
                  onChange={(event) => {
                    setDueDate(event.target.value);
                    void save({ dueDate: event.target.value || null });
                  }}
                  type="date"
                  value={dueDate}
                />
              </label>

              <label className="field" htmlFor="detail-sprint">
                <span className="label">Sprint</span>
                <select
                  className="input"
                  disabled={saving}
                  id="detail-sprint"
                  onChange={(event) => void save({ sprintId: event.target.value || null })}
                  value={detail.sprintId ?? ""}
                >
                  <option value="">{t("none")}</option>
                  {sprints.map((sprint) => (
                    <option key={sprint.id} value={sprint.id}>
                      {sprint.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="card" style={{ marginTop: "var(--space-5)" }}>
              <h3 className="card-title" style={{ marginBottom: "var(--space-3)" }}>
                {t("description")}
              </h3>
              <RichEditor
                initialContent={descriptionDoc}
                uploadTarget={{ issueId }}
                onBlur={(doc, text) => {
                  if (descriptionTimer.current) {
                    clearTimeout(descriptionTimer.current);
                    descriptionTimer.current = null;
                  }
                  if (text !== detail.bodyText) {
                    void save({ body: doc, bodyText: text });
                  }
                }}
                onChange={(doc, text) => {
                  setDescriptionDoc(doc);
                  setDescription(text);
                  if (descriptionTimer.current) {
                    clearTimeout(descriptionTimer.current);
                  }
                  descriptionTimer.current = setTimeout(() => {
                    descriptionTimer.current = null;
                    if (text !== detail.bodyText) {
                      void save({ body: doc, bodyText: text });
                    }
                  }, 2000);
                }}
                placeholder={t("descriptionPlaceholder")}
              />
            </div>

            <section style={{ marginTop: "var(--space-6)" }}>
              <h3 className="card-title">{t("labels")}</h3>
              <div className="row" style={{ marginTop: "var(--space-3)" }}>
                {labelOptions.map((label) => {
                  const selected = detail.labels.some((item) => item.id === label.id);
                  return (
                    <span className="row" key={label.id}>
                      <label className="chip">
                        <input
                          checked={selected}
                          disabled={saving}
                          onChange={() => {
                            const ids = selected
                              ? detail.labels
                                  .filter((item) => item.id !== label.id)
                                  .map((item) => item.id)
                              : [...detail.labels.map((item) => item.id), label.id];
                            void save({ labelIds: ids });
                          }}
                          type="checkbox"
                        />
                        {label.name}
                      </label>
                      <button
                        aria-label={`${t("remove")} ${label.name}`}
                        className="chip-action"
                        disabled={saving}
                        onClick={() => void removeLabel(label.id)}
                        type="button"
                      >
                        <X className="nav-icon" aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
                {labelOptions.length === 0 ? <span className="subtle">{t("none")}</span> : null}
              </div>
              <div className="row" style={{ marginTop: "var(--space-3)" }}>
                <input
                  className="input"
                  onChange={(event) => setNewLabel(event.target.value)}
                  placeholder={t("labels")}
                  value={newLabel}
                />
                <button
                  className="btn btn--sm"
                  disabled={saving || !newLabel.trim()}
                  onClick={() => void addLabel()}
                  type="button"
                >
                  {t("create")}
                </button>
              </div>
            </section>

            <section style={{ marginTop: "var(--space-6)" }}>
              <h3 className="card-title">{t("links")}</h3>
              {blockedBy && blockedBy.length > 0 ? (
                <p className="notice notice--danger" style={{ marginTop: "var(--space-3)" }}>
                  Blocked by {blockedBy.map((link) => link.issue.key).join(", ")}
                </p>
              ) : null}

              <div className="stack" style={{ marginTop: "var(--space-3)" }}>
                {detail.links.map((link) => (
                  <div className="list-row" key={link.id}>
                    <div className="row">
                      {link.direction === "incoming" ? (
                        <ArrowDownLeft className="nav-icon" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="nav-icon" aria-hidden="true" />
                      )}
                      <span className="mono subtle">{link.issue.key}</span>
                      <span>{link.issue.title}</span>
                      <span className="badge">{t(link.type)}</span>
                    </div>
                    <button
                      className="btn btn--ghost btn--sm"
                      disabled={saving}
                      onClick={() => void removeLink(link.id)}
                      type="button"
                    >
                      {t("remove")}
                    </button>
                  </div>
                ))}
              </div>

              <div className="row" style={{ marginTop: "var(--space-3)" }}>
                <input
                  className="input mono"
                  onChange={(event) => setLinkKey(event.target.value.toUpperCase())}
                  placeholder="PROJ-12"
                  value={linkKey}
                />
                <select
                  className="input"
                  onChange={(event) => setLinkType(event.target.value as LinkType)}
                  value={linkType}
                >
                  <option value="relates">{t("relates")}</option>
                  <option value="blocks">{t("blocks")}</option>
                  <option value="duplicates">{t("duplicates")}</option>
                </select>
                <button
                  className="btn btn--sm"
                  disabled={saving || !linkKey.trim()}
                  onClick={() => void addLink()}
                  type="button"
                >
                  <Link2 className="nav-icon" aria-hidden="true" />
                  {t("addLink")}
                </button>
              </div>
            </section>

            <section style={{ marginTop: "var(--space-6)" }}>
              <h3 className="card-title">{t("attachments")}</h3>
              <div className="stack" style={{ marginTop: "var(--space-3)" }}>
                {attachments.map((attachment) => (
                  <div className="list-row" key={attachment.id}>
                    <a
                      className="row"
                      href={`/api/files/${attachment.id}`}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <Link2 className="nav-icon" aria-hidden="true" />
                      <span>{attachment.filename}</span>
                      <span className="subtle">{formatBytes(attachment.size)}</span>
                    </a>
                  </div>
                ))}
                {attachments.length === 0 ? <p className="subtle">{t("noAttachments")}</p> : null}
              </div>
              <label className="btn btn--sm" style={{ marginTop: "var(--space-3)" }}>
                <input
                  className="visually-hidden"
                  disabled={saving}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      void uploadFile(file);
                    }
                    event.target.value = "";
                  }}
                  type="file"
                />
                {saving ? t("uploading") : t("upload")}
              </label>
            </section>

            <section style={{ marginTop: "var(--space-6)" }}>
              <div className="row" style={{ marginBottom: "var(--space-3)" }}>
                {(["comments", "activity", "all"] as const).map((value) => (
                  <button
                    aria-pressed={tab === value}
                    className={tab === value ? "btn btn--primary btn--sm" : "btn btn--sm"}
                    key={value}
                    onClick={() => setTab(value)}
                    type="button"
                  >
                    {t(value)}
                  </button>
                ))}
              </div>

              {tab !== "activity" ? (
                <>
                  {replyTo ? (
                    <div className="row" style={{ marginBottom: "var(--space-2)" }}>
                      <span className="badge">
                        {t("replyingTo", {
                          name:
                            comments.find((comment) => comment.id === replyTo)?.authorName ??
                            "comment",
                        })}
                      </span>
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => setReplyTo(null)}
                        type="button"
                      >
                        {common("cancel")}
                      </button>
                    </div>
                  ) : null}
                  <RichEditor
                    key={composerKey}
                    onChange={(doc, text) => {
                      setCommentBody(doc);
                      setCommentText(text);
                    }}
                    onSubmit={(doc, text) => {
                      setCommentBody(doc);
                      setCommentText(text);
                      void addComment(doc, text);
                    }}
                    placeholder={t("commentPlaceholder")}
                  />
                  <div
                    className="row"
                    style={{ justifyContent: "flex-end", marginTop: "var(--space-2)" }}
                  >
                    <button
                      className="btn btn--primary btn--sm"
                      disabled={saving || !commentText.trim()}
                      onClick={() => void addComment()}
                      type="button"
                    >
                      {t("addComment")}
                    </button>
                  </div>

                  <div className="stack" style={{ marginTop: "var(--space-4)" }}>
                    {comments.map((comment) => (
                      <div
                        className={comment.parentCommentId ? "comment comment--reply" : "comment"}
                        key={comment.id}
                      >
                        <div className="comment-head">
                          <Avatar
                            name={comment.authorName ?? comment.authorEmail ?? "Unknown"}
                            size="sm"
                            userId={comment.authorId ?? "unknown"}
                          />
                          <strong>
                            {comment.authorName ?? comment.authorEmail ?? "Unknown"}
                            {comment.edited ? <span className="subtle"> ({t("edit")})</span> : null}
                          </strong>
                          <span className="subtle">{formatDateTime(comment.createdAt)}</span>
                        </div>

                        {comment.deletedAt ? (
                          <p className="subtle">{t("commentDeleted")}</p>
                        ) : editingComment === comment.id ? (
                          <>
                            <textarea
                              className="input textarea"
                              onChange={(event) => setEditingText(event.target.value)}
                              rows={3}
                              value={editingText}
                            />
                            <div className="row" style={{ marginTop: "var(--space-2)" }}>
                              <button
                                className="btn btn--primary btn--sm"
                                disabled={saving || !editingText.trim()}
                                onClick={() => void saveComment(comment.id)}
                                type="button"
                              >
                                {t("save")}
                              </button>
                              <button
                                className="btn btn--ghost btn--sm"
                                onClick={() => setEditingComment(null)}
                                type="button"
                              >
                                {common("cancel")}
                              </button>
                            </div>
                          </>
                        ) : (
                          <RichContent
                            doc={comment.body as JSONContent | null}
                            fallback={comment.bodyText}
                          />
                        )}

                        {!comment.deletedAt && editingComment !== comment.id ? (
                          <div className="row">
                            {comment.canEdit ? (
                              <button
                                className="btn btn--ghost btn--sm"
                                onClick={() => {
                                  setEditingComment(comment.id);
                                  setEditingText(comment.bodyText);
                                }}
                                type="button"
                              >
                                {t("edit")}
                              </button>
                            ) : null}
                            {comment.canDelete ? (
                              <button
                                className="btn btn--ghost btn--sm"
                                onClick={() => void removeComment(comment.id)}
                                type="button"
                              >
                                {t("remove")}
                              </button>
                            ) : null}
                            {!comment.parentCommentId ? (
                              <button
                                className="btn btn--ghost btn--sm"
                                onClick={() => {
                                  setReplyTo(comment.id);
                                  setComposerKey((key) => key + 1);
                                }}
                                type="button"
                              >
                                {t("reply")}
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    {comments.length === 0 ? <p className="subtle">{t("noComments")}</p> : null}
                  </div>
                </>
              ) : null}

              {tab !== "comments" ? (
                <div className="stack" style={{ marginTop: "var(--space-4)" }}>
                  {events.map((event) => (
                    <div className="list-row" key={event.id}>
                      <span>
                        <strong>{event.type.replaceAll("_", " ")}</strong>
                        <span className="subtle">
                          {" "}
                          · {event.actorName ?? event.actorEmail ?? "system"}
                        </span>
                      </span>
                      <span className="subtle">{formatDateTime(event.createdAt)}</span>
                    </div>
                  ))}
                  {events.length === 0 ? <p className="subtle">{t("noActivity")}</p> : null}
                </div>
              ) : null}
            </section>

            <div
              className="row"
              style={{ marginTop: "var(--space-7)", justifyContent: "flex-end" }}
            >
              <button
                className="btn btn--ghost"
                disabled={saving}
                onClick={() => void removeIssue()}
                type="button"
              >
                <Trash2 className="nav-icon" aria-hidden="true" />
                {t("delete")}
              </button>
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
}

function TypeIcon({ type }: { type: IssueType }) {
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

function formatBytes(value: number): string {
  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
