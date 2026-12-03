"use client";

import type { JSONContent } from "@app/editor";
import { Avatar } from "@app/ui";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  BellOff,
  ChevronDown,
  Copy,
  Link2,
  MoreHorizontal,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { RichContent } from "@/components/rich-content";
import { RichEditor } from "@/components/rich-editor";
import type { IssueDetail, ProjectLabel, ProjectMember, ProjectSprint } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import {
  formatBytes,
  formatDateTime,
  type IssuePriority,
  type LinkType,
  TypeIcon,
  useIssueDetail,
} from "@/lib/use-issue-detail";

type DeletedIssue = {
  id: string;
  number: number;
  title: string;
  type: IssueDetail["type"];
  statusName: string;
  statusCategory: string;
  deletedAt: string | null;
};

export function IssueFullPage({
  canEdit,
  project,
  detail,
  deleted,
  labels,
  members,
  sprints,
}: {
  canEdit: boolean;
  project: { key: string; name: string };
  detail?: IssueDetail;
  deleted?: DeletedIssue;
  labels: ProjectLabel[];
  members: ProjectMember[];
  sprints: ProjectSprint[];
}) {
  if (deleted) {
    return <DeletedIssueView project={project} deleted={deleted} />;
  }

  if (!detail) {
    return null;
  }

  return (
    <IssueDocument
      canEdit={canEdit}
      project={project}
      detail={detail}
      labels={labels}
      members={members}
      sprints={sprints}
    />
  );
}

function Crumb({ project }: { project: { key: string; name: string } }) {
  return (
    <nav aria-label="Breadcrumb">
      <Link className="issue-crumb" href={`/p/${project.key}/list`}>
        <ArrowLeft className="nav-icon" aria-hidden="true" />
        <span>{project.name}</span>
      </Link>
    </nav>
  );
}

function DeletedIssueView({
  project,
  deleted,
}: {
  project: { key: string; name: string };
  deleted: DeletedIssue;
}) {
  const t = useTranslations("issues");
  const router = useRouter();
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function restore() {
    setRestoring(true);
    setError(null);

    try {
      await trpc.issues.restore.mutate({ issueId: deleted.id });
      router.refresh();
    } catch (restoreError) {
      setError(
        restoreError instanceof Error ? restoreError.message : "Could not restore the issue",
      );
      setRestoring(false);
    }
  }

  return (
    <div className="page">
      <Crumb project={project} />

      <header className="issue-page-head">
        <div className="issue-head">
          <TypeIcon type={deleted.type} />
          <span className="mono subtle">
            {project.key}-{deleted.number}
          </span>
        </div>
      </header>

      <div className="issue-page">
        <div className="stack">
          <p className="h1">{deleted.title}</p>
          <span className={`badge badge--${deleted.statusCategory}`}>
            <span className="dot" aria-hidden="true" />
            {deleted.statusName}
          </span>
          <div className="notice">
            <p>{t("deletedBanner")}</p>
            {deleted.deletedAt ? (
              <p className="subtle" style={{ margin: 0 }}>
                {formatDateTime(deleted.deletedAt)}
              </p>
            ) : null}
          </div>
          {error ? (
            <p className="notice notice--danger" role="alert">
              {error}
            </p>
          ) : null}
          <div>
            <button
              className="btn btn--primary"
              disabled={restoring}
              onClick={() => void restore()}
              type="button"
            >
              {t("restore")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function IssueDocument({
  canEdit,
  project,
  detail,
  labels,
  members,
  sprints,
}: {
  canEdit: boolean;
  project: { key: string; name: string };
  detail: IssueDetail;
  labels: ProjectLabel[];
  members: ProjectMember[];
  sprints: ProjectSprint[];
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<"status" | "more" | null>(null);
  const [copied, setCopied] = useState<"link" | "key" | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const statusAnchorRef = useRef<HTMLDivElement>(null);
  const moreAnchorRef = useRef<HTMLDivElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    description,
    descriptionDoc,
    descriptionTimer,
    detail: live,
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
    removeLabel,
    removeLink,
    replyTo,
    save,
    saving,
    setCommentBody,
    setCommentText,
    setComposerKey,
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
    setTitle,
    setTab,
    startDate,
    tab,
    title,
    toggleWatch,
    transition,
    transitions,
    dueDate,
    uploadFile,
    watchState,
    saveComment,
  } = useIssueDetail({
    issueId: detail.id,
    labels,
    onRemoved: () => router.push(`/p/${project.key}/list`),
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenMenu(null);
        return;
      }

      const target = event.target as HTMLElement | null;

      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (event.key === "e" && canEdit) {
        titleRef.current?.focus();
      } else if (event.key === "s" && canEdit) {
        setOpenMenu((menu) => (menu === "status" ? null : "status"));
      } else if (event.key === "w") {
        void toggleWatch();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [canEdit, toggleWatch]);

  useEffect(() => {
    if (!openMenu) {
      return;
    }

    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;

      if (statusAnchorRef.current?.contains(target) || moreAnchorRef.current?.contains(target)) {
        return;
      }

      setOpenMenu(null);
    }

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [openMenu]);

  useEffect(
    () => () => {
      if (copyTimer.current) {
        clearTimeout(copyTimer.current);
      }
    },
    [],
  );

  function flashCopied(kind: "link" | "key") {
    const value = kind === "link" ? `${window.location.origin}/browse/${detail.key}` : detail.key;
    void navigator.clipboard?.writeText(value);
    setCopied(kind);

    if (copyTimer.current) {
      clearTimeout(copyTimer.current);
    }

    copyTimer.current = setTimeout(() => setCopied(null), 2000);
  }

  if (loading && !live) {
    return (
      <div className="page">
        <Crumb project={project} />
        <p className="card-copy">{common("loading")}</p>
      </div>
    );
  }

  if (!live) {
    return (
      <div className="page">
        <Crumb project={project} />
        {error ? (
          <p className="notice notice--danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="page">
      <Crumb project={project} />

      <header className="issue-page-head">
        <div className="issue-head">
          <TypeIcon type={live.type} />
          <button
            className="issue-key mono"
            onClick={() => flashCopied("link")}
            title={t("copyLink")}
            type="button"
          >
            {live.key}
            <Copy className="nav-icon" aria-hidden="true" />
          </button>
          <input
            aria-label={t("title")}
            className="issue-title-input"
            disabled={!canEdit || saving}
            onBlur={() => {
              if (title.trim() && title !== live.title) {
                void save({ title });
              }
            }}
            onChange={(event) => setTitle(event.target.value)}
            ref={titleRef}
            value={title}
          />
        </div>

        <div className="row">
          {canEdit && transitions.length > 0 ? (
            <div className="menu-anchor" ref={statusAnchorRef}>
              <button
                aria-expanded={openMenu === "status"}
                aria-haspopup="menu"
                className="status-btn"
                onClick={() => setOpenMenu((menu) => (menu === "status" ? null : "status"))}
                type="button"
              >
                <span className={`badge badge--${live.status.category}`}>
                  <span className="dot" aria-hidden="true" />
                  {live.status.name}
                </span>
                <ChevronDown className="nav-icon" aria-hidden="true" />
              </button>
              {openMenu === "status" ? (
                <div className="menu" role="menu">
                  {transitions.map((status) => (
                    <button
                      className="menu-item"
                      key={status.id}
                      onClick={() => {
                        setOpenMenu(null);
                        void transition(status.id);
                      }}
                      role="menuitem"
                      type="button"
                    >
                      <span className={`badge badge--${status.category}`}>{status.name}</span>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <span className={`badge badge--${live.status.category}`}>
              <span className="dot" aria-hidden="true" />
              {live.status.name}
            </span>
          )}

          <button
            aria-label={watchState ? t("unwatch") : t("watch")}
            className="btn btn--ghost btn--sm"
            disabled={saving}
            onClick={() => void toggleWatch()}
            title={watchState ? t("unwatch") : t("watch")}
            type="button"
          >
            {watchState ? (
              <BellOff className="nav-icon" aria-hidden="true" />
            ) : (
              <Bell className="nav-icon" aria-hidden="true" />
            )}
          </button>

          <div className="menu-anchor" ref={moreAnchorRef}>
            <button
              aria-expanded={openMenu === "more"}
              aria-haspopup="menu"
              aria-label={t("more")}
              className="btn btn--ghost btn--sm"
              onClick={() => setOpenMenu((menu) => (menu === "more" ? null : "more"))}
              type="button"
            >
              <MoreHorizontal className="nav-icon" aria-hidden="true" />
            </button>
            {openMenu === "more" ? (
              <div className="menu" role="menu">
                <button
                  className="menu-item"
                  onClick={() => {
                    setOpenMenu(null);
                    flashCopied("link");
                  }}
                  role="menuitem"
                  type="button"
                >
                  <Copy className="nav-icon" aria-hidden="true" />
                  {copied === "link" ? t("linkCopied") : t("copyLink")}
                </button>
                <button
                  className="menu-item"
                  onClick={() => {
                    setOpenMenu(null);
                    flashCopied("key");
                  }}
                  role="menuitem"
                  type="button"
                >
                  <Copy className="nav-icon" aria-hidden="true" />
                  {copied === "key" ? t("keyCopied") : t("copyKey")}
                </button>
                {canEdit ? (
                  <>
                    <div className="menu-sep" role="none" />
                    <button
                      className="menu-item menu-item--danger"
                      onClick={() => {
                        setOpenMenu(null);
                        void removeIssue();
                      }}
                      role="menuitem"
                      type="button"
                    >
                      <Trash2 className="nav-icon" aria-hidden="true" />
                      {t("delete")}
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <div className="issue-page">
        <div className="stack">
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

          <section className="card">
            <h3 className="card-title" style={{ marginBottom: "var(--space-3)" }}>
              {t("description")}
            </h3>
            {canEdit ? (
              <RichEditor
                initialContent={descriptionDoc}
                uploadTarget={{ issueId: live.id }}
                onBlur={(doc, text) => {
                  if (descriptionTimer.current) {
                    clearTimeout(descriptionTimer.current);
                    descriptionTimer.current = null;
                  }
                  if (text !== live.bodyText) {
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
                    if (text !== live.bodyText) {
                      void save({ body: doc, bodyText: text });
                    }
                  }, 2000);
                }}
                placeholder={t("descriptionPlaceholder")}
              />
            ) : (
              <RichContent doc={descriptionDoc} fallback={description} />
            )}
          </section>

          {live.children.length > 0 || live.type === "epic" ? (
            <section>
              <h3 className="card-title">{t("subIssues")}</h3>
              <div className="stack" style={{ marginTop: "var(--space-3)" }}>
                {live.children.map((child) => (
                  <Link className="list-row" key={child.id} href={`/browse/${child.key}`}>
                    <div className="row">
                      <TypeIcon type={child.type} />
                      <span className="mono subtle">{child.key}</span>
                      <span>{child.title}</span>
                      <span className={`badge badge--${child.status.category}`}>
                        <span className="dot" aria-hidden="true" />
                        {child.status.name}
                      </span>
                    </div>
                  </Link>
                ))}
                {live.children.length === 0 ? <p className="subtle">{t("noSubIssues")}</p> : null}
              </div>
            </section>
          ) : null}

          <section>
            <h3 className="card-title">{t("labels")}</h3>
            <div className="row" style={{ marginTop: "var(--space-3)" }}>
              {labelOptions.map((label) => {
                const selected = live.labels.some((item) => item.id === label.id);
                return (
                  <span className="row" key={label.id}>
                    <label className="chip">
                      <input
                        checked={selected}
                        disabled={!canEdit || saving}
                        onChange={() => {
                          const ids = selected
                            ? live.labels
                                .filter((item) => item.id !== label.id)
                                .map((item) => item.id)
                            : [...live.labels.map((item) => item.id), label.id];
                          void save({ labelIds: ids });
                        }}
                        type="checkbox"
                      />
                      {label.name}
                    </label>
                    {canEdit ? (
                      <button
                        aria-label={`${t("remove")} ${label.name}`}
                        className="chip-action"
                        disabled={saving}
                        onClick={() => void removeLabel(label.id)}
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
            {canEdit ? (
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
            ) : null}
          </section>

          <section>
            <h3 className="card-title">{t("links")}</h3>
            {blockedBy && blockedBy.length > 0 ? (
              <p className="notice notice--danger" style={{ marginTop: "var(--space-3)" }}>
                {t("blockedBy", { keys: blockedBy.map((link) => link.issue.key).join(", ") })}
              </p>
            ) : null}

            <div className="stack" style={{ marginTop: "var(--space-3)" }}>
              {live.links.map((link) => (
                <div className="list-row" key={link.id}>
                  <div className="row">
                    {link.direction === "incoming" ? (
                      <ArrowDownLeft className="nav-icon" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="nav-icon" aria-hidden="true" />
                    )}
                    <Link className="mono subtle" href={`/browse/${link.issue.key}`}>
                      {link.issue.key}
                    </Link>
                    <Link href={`/browse/${link.issue.key}`}>{link.issue.title}</Link>
                    <span className="badge">{t(link.type)}</span>
                  </div>
                  {canEdit ? (
                    <button
                      className="btn btn--ghost btn--sm"
                      disabled={saving}
                      onClick={() => void removeLink(link.id)}
                      type="button"
                    >
                      {t("remove")}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            {canEdit ? (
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
            ) : null}
          </section>

          <section>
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
            {canEdit ? (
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
            ) : null}
          </section>

          <section>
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
                {canEdit ? (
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
                          {canEdit && !comment.parentCommentId ? (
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
        </div>

        <aside className="issue-props" aria-label={t("properties")}>
          <label className="field" htmlFor="full-assignee">
            <span className="label">{t("assignee")}</span>
            <select
              className="input"
              disabled={!canEdit || saving}
              id="full-assignee"
              onChange={(event) => void save({ assigneeId: event.target.value || null })}
              value={live.assignee?.id ?? ""}
            >
              <option value="">{t("unassigned")}</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field" htmlFor="full-priority">
            <span className="label">{t("priority")}</span>
            <select
              className="input"
              disabled={!canEdit || saving}
              id="full-priority"
              onChange={(event) => void save({ priority: event.target.value as IssuePriority })}
              value={live.priority}
            >
              <option value="lowest">{t("priorityLowest")}</option>
              <option value="low">{t("priorityLow")}</option>
              <option value="medium">{t("priorityMedium")}</option>
              <option value="high">{t("priorityHigh")}</option>
              <option value="highest">{t("priorityHighest")}</option>
            </select>
          </label>

          <label className="field" htmlFor="full-estimate">
            <span className="label">{t("estimate")}</span>
            <input
              className="input"
              disabled={!canEdit || saving}
              id="full-estimate"
              inputMode="decimal"
              onBlur={() => {
                const next = estimate.trim();
                if (next !== (live.estimate ?? "")) {
                  void save({ estimate: next || null });
                }
              }}
              onChange={(event) => setEstimate(event.target.value)}
              value={estimate}
            />
          </label>

          <label className="field" htmlFor="full-start">
            <span className="label">{t("startDate")}</span>
            <input
              className="input"
              disabled={!canEdit || saving}
              id="full-start"
              onChange={(event) => {
                setStartDate(event.target.value);
                void save({ startDate: event.target.value || null });
              }}
              type="date"
              value={startDate}
            />
          </label>

          <label className="field" htmlFor="full-due">
            <span className="label">{t("dueDate")}</span>
            <input
              className="input"
              disabled={!canEdit || saving}
              id="full-due"
              onChange={(event) => {
                setDueDate(event.target.value);
                void save({ dueDate: event.target.value || null });
              }}
              type="date"
              value={dueDate}
            />
          </label>

          <label className="field" htmlFor="full-sprint">
            <span className="label">{t("sprint")}</span>
            <select
              className="input"
              disabled={!canEdit || saving}
              id="full-sprint"
              onChange={(event) => void save({ sprintId: event.target.value || null })}
              value={live.sprintId ?? ""}
            >
              <option value="">{t("none")}</option>
              {sprints.map((sprint) => (
                <option key={sprint.id} value={sprint.id}>
                  {sprint.name}
                </option>
              ))}
            </select>
          </label>
        </aside>
      </div>
    </div>
  );
}
