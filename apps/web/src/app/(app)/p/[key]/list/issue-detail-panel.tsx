"use client";

import type { JSONContent } from "@app/editor";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardTitle,
  Checkbox,
  IconButton,
  Input,
  Select,
  Textarea,
} from "@app/ui";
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
import { useEffect, useId } from "react";
import { AttachmentItem } from "@/components/attachment-view";
import { IssueStatusBadge } from "@/components/issue-inline-fields";
import { IssueProperties } from "@/components/issue-properties";
import { IssueWorklogs } from "@/components/issue-worklogs";
import { LoadingOverlay } from "@/components/loading-overlay";
import { RichContent } from "@/components/rich-content";
import { RichEditor } from "@/components/rich-editor";
import type { ProjectLabel, ProjectMember, ProjectSprint, ProjectStatus } from "@/lib/issue-types";
import { formatDateTime, type LinkType, TypeIcon, useIssueDetail } from "@/lib/use-issue-detail";
import "./side-panel.css";
import "@/components/comment.css";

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
  const panelTitleId = useId();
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
      <aside aria-labelledby={panelTitleId} aria-modal="true" className="side-panel" role="dialog">
        <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-between">
          <span className="font-[family-name:var(--font-mono)] text-fg-subtle" id={panelTitleId}>
            {detail?.key ?? "…"}
          </span>
          <div className="flex flex-wrap items-center gap-[var(--space-3)]">
            {detail && browseHref ? (
              <>
                <Button asChild size="sm" variant="ghost">
                  <Link href={browseHref} title={t("openFullPage")}>
                    <ExternalLink aria-hidden="true" />
                    {t("openFullPage")}
                  </Link>
                </Button>
                <Button asChild size="sm" variant="ghost">
                  <Link href={browseHref} target="_blank" title={t("openInNewTab")}>
                    <span className="sr-only">{t("openInNewTab")}</span>
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </>
            ) : null}
            <Button
              disabled={saving || !canEdit}
              onClick={() => void toggleWatch()}
              size="sm"
              type="button"
              variant="ghost"
            >
              {watchState ? <BellOff aria-hidden="true" /> : <Bell aria-hidden="true" />}
              {watchState ? t("unwatch") : t("watch")}
            </Button>
            <IconButton
              label={common("cancel")}
              onClick={onClose}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X aria-hidden="true" />
            </IconButton>
          </div>
        </div>

        {loading ? <LoadingOverlay label={common("loading")} /> : null}

        {detail ? (
          <>
            <div className="issue-head">
              <TypeIcon type={detail.type} />
              <Input
                aria-label={t("summary")}
                className="h-auto min-w-0 flex-1 border-0 bg-transparent px-0 text-[length:var(--text-lg)] font-[number:var(--weight-semibold)] leading-[1.3]"
                disabled={saving || !canEdit}
                onBlur={() => {
                  if (title.trim() && title !== detail.title) {
                    void save({ title });
                  }
                }}
                onChange={(event) => setTitle(event.target.value)}
                value={title}
              />
              <IssueStatusBadge status={detail.status} />
            </div>

            {conflict ? (
              <div
                className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
                role="alert"
              >
                <strong>{t("conflict")}</strong>
                <p className="my-[var(--space-2)]">{t("conflictCopy")}</p>
                <Button
                  onClick={refreshWithDraftPreserved}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("refresh")}
                </Button>
              </div>
            ) : null}

            {error ? (
              <p
                className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
                role="alert"
              >
                {error}
              </p>
            ) : null}
            {notice && !error ? (
              <Badge role="status" variant="success">
                {notice}
              </Badge>
            ) : null}

            <div className="detail-grid">
              <label
                className="grid gap-[var(--space-2)] mb-[var(--space-5)]"
                htmlFor="detail-status"
              >
                <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                  {t("status")}
                </span>
                <Select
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
                </Select>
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

            <Card className="mt-[var(--space-5)] p-[var(--space-6)]">
              <CardTitle className="mb-[var(--space-3)]">{t("description")}</CardTitle>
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
            </Card>

            <div className="mt-[var(--space-5)]">
              <IssueWorklogs canLog={canEdit} issueId={issueId} />
            </div>

            <section className="mt-[var(--space-6)]">
              <CardTitle>{t("labels")}</CardTitle>
              <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-3)]">
                {labelOptions.map((label) => {
                  const selected = detail.labels.some((item) => item.id === label.id);
                  return (
                    <span
                      className="flex flex-wrap items-center gap-[var(--space-3)]"
                      key={label.id}
                    >
                      <label
                        className="inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg"
                        htmlFor={`detail-label-${label.id}`}
                      >
                        <Checkbox
                          checked={selected}
                          disabled={saving || !canEdit}
                          id={`detail-label-${label.id}`}
                          onChange={() => {
                            const ids = selected
                              ? detail.labels
                                  .filter((item) => item.id !== label.id)
                                  .map((item) => item.id)
                              : [...detail.labels.map((item) => item.id), label.id];
                            void save({ labelIds: ids });
                          }}
                        />
                        {label.name}
                      </label>
                      {selected ? (
                        <button
                          aria-label={`${t("remove")} ${label.name}`}
                          className="cursor-pointer border-0 bg-transparent p-0 text-inherit"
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
                          <X className="size-4 shrink-0" aria-hidden="true" />
                        </button>
                      ) : null}
                    </span>
                  );
                })}
                {labelOptions.length === 0 ? (
                  <span className="text-fg-subtle">{t("none")}</span>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-3)]">
                <Input
                  className="min-w-0 w-auto"
                  onChange={(event) => setNewLabel(event.target.value)}
                  placeholder={t("labels")}
                  value={newLabel}
                />
                <Button
                  disabled={saving || !newLabel.trim()}
                  onClick={() => void addLabel()}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("create")}
                </Button>
              </div>
            </section>

            <section className="mt-[var(--space-6)]">
              <CardTitle>{t("links")}</CardTitle>
              {blockedBy && blockedBy.length > 0 ? (
                <p className="mt-[var(--space-3)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger">
                  Blocked by {blockedBy.map((link) => link.issue.key).join(", ")}
                </p>
              ) : null}

              <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-3)]">
                {detail.links.map((link) => (
                  <div
                    className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                    key={link.id}
                  >
                    <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                      {link.direction === "incoming" ? (
                        <ArrowDownLeft className="size-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                        {link.issue.key}
                      </span>
                      <span>{link.issue.title}</span>
                      <Badge>{t(link.type)}</Badge>
                    </div>
                    <Button
                      disabled={saving || !canEdit}
                      onClick={() => void removeLink(link.id)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("remove")}
                    </Button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-3)]">
                <Input
                  className="min-w-0 w-auto font-[family-name:var(--font-mono)]"
                  onChange={(event) => setLinkKey(event.target.value.toUpperCase())}
                  placeholder="PROJ-12"
                  value={linkKey}
                />
                <Select
                  className="w-auto"
                  onChange={(event) => setLinkType(event.target.value as LinkType)}
                  value={linkType}
                >
                  <option value="relates">{t("relates")}</option>
                  <option value="blocks">{t("blocks")}</option>
                  <option value="duplicates">{t("duplicates")}</option>
                </Select>
                <Button
                  disabled={saving || !linkKey.trim()}
                  onClick={() => void addLink()}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  <Link2 aria-hidden="true" />
                  {t("addLink")}
                </Button>
              </div>
            </section>

            <section className="mt-[var(--space-6)]">
              <CardTitle>{t("attachments")}</CardTitle>
              <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-3)]">
                {attachments.map((attachment) => (
                  <AttachmentItem attachment={attachment} key={attachment.id} />
                ))}
                {attachments.length === 0 ? (
                  <p className="text-fg-subtle">{t("noAttachments")}</p>
                ) : null}
              </div>
              <Button asChild size="sm" variant="secondary">
                <label className="mt-[var(--space-3)] cursor-pointer">
                  <input
                    className="sr-only"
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
              </Button>
            </section>

            <section className="mt-[var(--space-6)]">
              <div className="flex flex-wrap items-center gap-[var(--space-3)] mb-[var(--space-3)]">
                {(["comments", "activity", "all"] as const).map((value) => (
                  <Button
                    aria-pressed={tab === value}
                    key={value}
                    onClick={() => setTab(value)}
                    size="sm"
                    type="button"
                    variant={tab === value ? "primary" : "secondary"}
                  >
                    {t(value)}
                  </Button>
                ))}
              </div>

              {tab !== "activity" ? (
                <>
                  {replyTo ? (
                    <div className="flex flex-wrap items-center gap-[var(--space-3)] mb-[var(--space-2)]">
                      <Badge>
                        {t("replyingTo", {
                          name:
                            comments.find((comment) => comment.id === replyTo)?.authorName ??
                            "comment",
                        })}
                      </Badge>
                      <Button
                        onClick={() => setReplyTo(null)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        {common("cancel")}
                      </Button>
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
                      <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-2)] justify-end">
                        <Button
                          disabled={saving || !commentText.trim()}
                          onClick={() => void addComment()}
                          size="sm"
                          type="button"
                          variant="primary"
                        >
                          {t("addComment")}
                        </Button>
                      </div>
                    </>
                  ) : null}

                  <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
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
                            {comment.edited ? (
                              <span className="text-fg-subtle"> ({t("edit")})</span>
                            ) : null}
                          </strong>
                          <span className="text-fg-subtle">
                            {formatDateTime(comment.createdAt)}
                          </span>
                        </div>

                        {comment.deletedAt ? (
                          <p className="text-fg-subtle">{t("commentDeleted")}</p>
                        ) : editingComment === comment.id ? (
                          <>
                            <Textarea
                              className="min-h-[120px] resize-y"
                              onChange={(event) => setEditingText(event.target.value)}
                              rows={3}
                              value={editingText}
                            />
                            <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-2)]">
                              <Button
                                disabled={saving || !editingText.trim()}
                                onClick={() => void saveComment(comment.id)}
                                size="sm"
                                type="button"
                                variant="primary"
                              >
                                {t("save")}
                              </Button>
                              <Button
                                onClick={() => setEditingComment(null)}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                {common("cancel")}
                              </Button>
                            </div>
                          </>
                        ) : (
                          <RichContent
                            doc={comment.body as JSONContent | null}
                            fallback={comment.bodyText}
                          />
                        )}

                        {!comment.deletedAt && editingComment !== comment.id ? (
                          <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                            {comment.canEdit ? (
                              <Button
                                onClick={() => {
                                  setEditingComment(comment.id);
                                  setEditingText(comment.bodyText);
                                }}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                {t("edit")}
                              </Button>
                            ) : null}
                            {comment.canDelete ? (
                              <Button
                                onClick={() => void removeComment(comment.id)}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                {t("remove")}
                              </Button>
                            ) : null}
                            {!comment.parentCommentId ? (
                              <Button
                                onClick={() => {
                                  setReplyTo(comment.id);
                                  setComposerKey((key) => key + 1);
                                }}
                                size="sm"
                                type="button"
                                variant="ghost"
                              >
                                {t("reply")}
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    ))}
                    {comments.length === 0 ? (
                      <p className="text-fg-subtle">{t("noComments")}</p>
                    ) : null}
                  </div>
                </>
              ) : null}

              {tab !== "comments" ? (
                <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
                  {events.map((event) => (
                    <div
                      className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                      key={event.id}
                    >
                      <span>
                        <strong>{event.type.replaceAll("_", " ")}</strong>
                        <span className="text-fg-subtle">
                          {" "}
                          · {event.actorName ?? event.actorEmail ?? "system"}
                        </span>
                      </span>
                      <span className="text-fg-subtle">{formatDateTime(event.createdAt)}</span>
                    </div>
                  ))}
                  {events.length === 0 ? <p className="text-fg-subtle">{t("noActivity")}</p> : null}
                </div>
              ) : null}
            </section>

            <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-7)] justify-end">
              <Button
                disabled={saving || !canEdit}
                onClick={() => {
                  if (window.confirm(t("confirmDelete"))) {
                    void removeIssue();
                  }
                }}
                type="button"
                variant="ghost"
              >
                <Trash2 aria-hidden="true" />
                {t("delete")}
              </Button>
            </div>
          </>
        ) : null}
      </aside>
    </div>
  );
}
