"use client";

import type { JSONContent } from "@app/editor";
import { Avatar } from "@app/ui";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  BellOff,
  ExternalLink,
  Link2,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { AttachmentItem } from "@/components/attachment-view";
import { IssueProperties } from "@/components/issue-properties";
import { IssueWorklogs } from "@/components/issue-worklogs";
import { LoadingOverlay } from "@/components/loading-overlay";
import { RichContent } from "@/components/rich-content";
import { RichEditor } from "@/components/rich-editor";
import type { ProjectLabel, ProjectMember, ProjectSprint, ProjectStatus } from "@/lib/issue-types";
import { formatDateTime, type LinkType, TypeIcon, useIssueDetail } from "@/lib/use-issue-detail";

export function IssueDetailPanel({
  issueId,
  canComment,
  canEdit,
  statuses,
  members,
  labels,
  sprints,
  from,
  returnTo,
  onClose,
  onChanged,
}: {
  issueId: string;
  canComment: boolean;
  canEdit: boolean;
  statuses: ProjectStatus[];
  members: ProjectMember[];
  labels: ProjectLabel[];
  sprints: ProjectSprint[];
  from?: string | null;
  returnTo?: string | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const {
    addComment,
    addLabel,
    addLink,
    attachments,
    blockedBy,
    commentText,
    comments,
    composerKey,
    conflict,
    descriptionDoc,
    descriptionTimer,
    detail,
    editingComment,
    editingText,
    estimate,
    events,
    error,
    labelOptions,
    linkKey,
    linkType,
    loading,
    newLabel,
    notice,
    refreshWithDraftPreserved,
    removeComment,
    removeIssue,
    removeLink,
    replyTo,
    save,
    saving,
    setCommentBody,
    setCommentText,
    setDescription,
    setDescriptionDoc,
    setEditingComment,
    setEditingText,
    setEstimate,
    setDueDate,
    setLinkKey,
    setLinkType,
    setNewLabel,
    setReplyTo,
    setStartDate,
    setComposerKey,
    setTitle,
    setTab,
    startDate,
    tab,
    title,
    toggleWatch,
    transition,
    dueDate,
    uploadFile,
    watchState,
    saveComment,
  } = useIssueDetail({
    issueId,
    labels,
    onSaved: onChanged,
    onRemoved: onClose,
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const browseHref = detail
    ? `/browse/${detail.key}${
        returnTo
          ? `?from=${encodeURIComponent(from ?? "list")}&returnTo=${encodeURIComponent(returnTo)}`
          : ""
      }`
    : null;

  return (
    <div className="panel-backdrop" role="presentation">
      <aside aria-modal="true" className="side-panel" role="dialog">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="mono subtle">{detail?.key ?? "…"}</span>
          <div className="row">
            {detail && browseHref ? (
              <>
                <Link
                  className="btn btn--ghost btn--sm"
                  href={browseHref}
                  title={t("openFullPage")}
                >
                  <ExternalLink aria-hidden="true" className="nav-icon" />
                  {t("openFullPage")}
                </Link>
                <Link
                  className="btn btn--ghost btn--sm"
                  href={browseHref}
                  target="_blank"
                  title={t("openInNewTab")}
                >
                  <span className="visually-hidden">{t("openInNewTab")}</span>
                  <ArrowUpRight aria-hidden="true" className="nav-icon" />
                </Link>
              </>
            ) : null}
            <button
              className="btn btn--ghost btn--sm"
              disabled={saving || !canEdit}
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

        {loading ? <LoadingOverlay label={common("loading")} /> : null}

        {detail ? (
          <>
            <div className="issue-head">
              <TypeIcon type={detail.type} />
              <input
                aria-label={t("summary")}
                className="issue-title-input"
                disabled={saving || !canEdit}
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
                <button className="btn btn--sm" onClick={refreshWithDraftPreserved} type="button">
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
                  disabled={saving || !canEdit}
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

              <IssueProperties
                canEdit={canEdit}
                detail={detail}
                dueDate={dueDate}
                estimate={estimate}
                idPrefix="detail"
                members={members}
                save={save}
                saving={saving}
                setDueDate={setDueDate}
                setEstimate={setEstimate}
                setStartDate={setStartDate}
                sprints={sprints}
                startDate={startDate}
              />
            </div>

            <div className="card" style={{ marginTop: "var(--space-5)" }}>
              <h3 className="card-title" style={{ marginBottom: "var(--space-3)" }}>
                {t("description")}
              </h3>
              {canEdit ? (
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
              ) : (
                <RichContent doc={detail.body as JSONContent | null} fallback={detail.bodyText} />
              )}
            </div>

            <div style={{ marginTop: "var(--space-5)" }}>
              <IssueWorklogs canLog={canEdit} issueId={issueId} />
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
                          disabled={saving || !canEdit}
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
                      {selected ? (
                        <button
                          aria-label={`${t("remove")} ${label.name}`}
                          className="chip-action"
                          disabled={saving || !canEdit}
                          onClick={() =>
                            void save({
                              labelIds: detail.labels
                                .filter((item) => item.id !== label.id)
                                .map((item) => item.id),
                            })
                          }
                          type="button"
                        >
                          <X className="nav-icon" aria-hidden="true" />
                        </button>
                      ) : null}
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
                      disabled={saving || !canEdit}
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
                  <AttachmentItem attachment={attachment} key={attachment.id} />
                ))}
                {attachments.length === 0 ? <p className="subtle">{t("noAttachments")}</p> : null}
              </div>
              <label className="btn btn--sm" style={{ marginTop: "var(--space-3)" }}>
                <input
                  className="visually-hidden"
                  disabled={saving || !canEdit}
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
                  {canComment ? (
                    <>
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
                    </>
                  ) : null}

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
                disabled={saving || !canEdit}
                onClick={() => {
                  if (window.confirm(t("confirmDelete"))) {
                    void removeIssue();
                  }
                }}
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
