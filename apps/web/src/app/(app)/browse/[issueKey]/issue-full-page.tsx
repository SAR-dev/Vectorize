"use client";

import type { JSONContent } from "@app/editor";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardTitle,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  Input,
  Select,
  Textarea,
} from "@app/ui";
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
import { AttachmentItem } from "@/components/attachment-view";
import { IssueStatusBadge } from "@/components/issue-inline-fields";
import { IssueProperties } from "@/components/issue-properties";
import { IssueWorklogs } from "@/components/issue-worklogs";
import { LoadingOverlay } from "@/components/loading-overlay";
import { RichContent } from "@/components/rich-content";
import { RichEditor } from "@/components/rich-editor";
import type { IssueDetail, ProjectLabel, ProjectMember, ProjectSprint } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";
import { formatDateTime, type LinkType, TypeIcon, useIssueDetail } from "@/lib/use-issue-detail";
import "@/components/comment.css";
import "./issue-page.css";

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
  issueKey,
  labels,
  members,
  returnTo,
  sprints,
}: {
  canEdit: boolean;
  project: { key: string; name: string };
  detail?: IssueDetail;
  deleted?: DeletedIssue;
  issueKey?: string;
  labels: ProjectLabel[];
  members: ProjectMember[];
  returnTo?: string | null;
  sprints: ProjectSprint[];
}) {
  if (deleted) {
    return (
      <DeletedIssueView
        deleted={deleted}
        issueKey={issueKey}
        project={project}
        returnTo={returnTo}
      />
    );
  }

  if (!detail) {
    return null;
  }

  return (
    <IssueDocument
      canEdit={canEdit}
      detail={detail}
      issueKey={issueKey}
      labels={labels}
      members={members}
      project={project}
      returnTo={returnTo}
      sprints={sprints}
    />
  );
}

function Crumb({
  project,
  issueKey,
  returnTo,
}: {
  project: { key: string; name: string };
  issueKey?: string;
  returnTo?: string | null;
}) {
  return (
    <nav aria-label="Breadcrumb">
      <span className="issue-crumb-row">
        <Link className="issue-crumb" href={returnTo ?? `/p/${project.key}/list`}>
          <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
          <span>{project.name}</span>
        </Link>
        {issueKey ? (
          <span className="font-[family-name:var(--font-mono)] text-fg-subtle">/ {issueKey}</span>
        ) : null}
      </span>
    </nav>
  );
}

function DeletedIssueView({
  project,
  deleted,
  issueKey,
  returnTo,
}: {
  project: { key: string; name: string };
  deleted: DeletedIssue;
  issueKey?: string;
  returnTo?: string | null;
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
      <Crumb issueKey={issueKey} project={project} returnTo={returnTo} />

      <header className="issue-page-head">
        <div className="issue-head">
          <TypeIcon type={deleted.type} />
          <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
            {project.key}-{deleted.number}
          </span>
        </div>
      </header>

      <div className="issue-page">
        <div className="flex flex-col gap-[var(--space-4)]">
          <p className="m-0 text-[length:var(--text-title)] font-[number:var(--weight-semibold)] leading-[var(--leading-tight)] tracking-[-0.01em]">
            {deleted.title}
          </p>
          <IssueStatusBadge
            status={{ category: deleted.statusCategory, name: deleted.statusName }}
          />
          <div className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-accent-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-accent">
            <p className="m-0">{t("deletedBanner")}</p>
            {deleted.deletedAt ? (
              <p className="m-0 mt-[var(--space-2)] text-fg-subtle">
                {formatDateTime(deleted.deletedAt)}
              </p>
            ) : null}
          </div>
          {error ? (
            <p
              className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
          <div>
            <Button
              disabled={restoring}
              onClick={() => void restore()}
              type="button"
              variant="primary"
            >
              {t("restore")}
            </Button>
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
  issueKey,
  labels,
  members,
  returnTo,
  sprints,
}: {
  canEdit: boolean;
  project: { key: string; name: string };
  detail: IssueDetail;
  issueKey?: string;
  labels: ProjectLabel[];
  members: ProjectMember[];
  returnTo?: string | null;
  sprints: ProjectSprint[];
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<"status" | "more" | null>(null);
  const [copied, setCopied] = useState<"link" | "key" | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);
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
        <Crumb issueKey={issueKey} project={project} returnTo={returnTo} />
        <LoadingOverlay label={common("loading")} />
      </div>
    );
  }

  if (!live) {
    return (
      <div className="page">
        <Crumb issueKey={issueKey} project={project} returnTo={returnTo} />
        {error ? (
          <p
            className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="page">
      <Crumb issueKey={issueKey} project={project} returnTo={returnTo} />

      <header className="issue-page-head">
        <div className="issue-head">
          <TypeIcon type={live.type} />
          <button
            className="issue-key"
            onClick={() => flashCopied("link")}
            title={t("copyLink")}
            type="button"
          >
            {live.key}
            <Copy className="size-4 shrink-0" aria-hidden="true" />
          </button>
          <Input
            aria-label={t("summary")}
            className="h-auto min-w-0 flex-1 border-0 bg-transparent px-0 text-[length:var(--text-lg)] font-[number:var(--weight-semibold)] leading-[1.3]"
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

        <div className="flex flex-wrap items-center gap-[var(--space-3)]">
          {canEdit && transitions.length > 0 ? (
            <DropdownMenu
              onOpenChange={(open) => setOpenMenu(open ? "status" : null)}
              open={openMenu === "status"}
            >
              <DropdownMenuTrigger asChild>
                <Button className="bg-subtle px-[var(--space-3)]" variant="secondary">
                  <IssueStatusBadge status={live.status} />
                  <ChevronDown aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {transitions.map((status) => (
                  <DropdownMenuItem
                    key={status.id}
                    onSelect={() => {
                      void transition(status.id);
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={`status-dot status-dot--${status.category}`}
                    />
                    {status.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <IssueStatusBadge status={live.status} />
          )}

          <IconButton
            label={watchState ? t("unwatch") : t("watch")}
            disabled={saving}
            onClick={() => void toggleWatch()}
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            {watchState ? <BellOff aria-hidden="true" /> : <Bell aria-hidden="true" />}
          </IconButton>

          <DropdownMenu
            onOpenChange={(open) => setOpenMenu(open ? "more" : null)}
            open={openMenu === "more"}
          >
            <DropdownMenuTrigger asChild>
              <IconButton label={t("more")} size="icon-sm" type="button" variant="ghost">
                <MoreHorizontal aria-hidden="true" />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  flashCopied("link");
                }}
              >
                <Copy aria-hidden="true" />
                {copied === "link" ? t("linkCopied") : t("copyLink")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  flashCopied("key");
                }}
              >
                <Copy aria-hidden="true" />
                {copied === "key" ? t("keyCopied") : t("copyKey")}
              </DropdownMenuItem>
              {canEdit ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-danger"
                    onSelect={() => {
                      void removeIssue();
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                    {t("delete")}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <div className="issue-page">
        <div className="flex flex-col gap-[var(--space-4)]">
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

          <Card className="p-[var(--space-6)]">
            <CardTitle className="mb-[var(--space-3)]">{t("description")}</CardTitle>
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
          </Card>

          {live.children.length > 0 || live.type === "epic" ? (
            <section>
              <CardTitle>{t("subIssues")}</CardTitle>
              <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-3)]">
                {live.children.map((child) => (
                  <Link
                    className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                    key={child.id}
                    href={`/browse/${child.key}`}
                  >
                    <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                      <TypeIcon type={child.type} />
                      <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                        {child.key}
                      </span>
                      <span>{child.title}</span>
                      <IssueStatusBadge status={child.status} />
                    </div>
                  </Link>
                ))}
                {live.children.length === 0 ? (
                  <p className="text-fg-subtle">{t("noSubIssues")}</p>
                ) : null}
              </div>
            </section>
          ) : null}

          <IssueWorklogs canLog={canEdit} issueId={live.id} />

          <section>
            <CardTitle>{t("labels")}</CardTitle>
            <div className="flex flex-wrap items-center gap-[var(--space-3)] mt-[var(--space-3)]">
              {labelOptions.map((label) => {
                const selected = live.labels.some((item) => item.id === label.id);
                return (
                  <span className="flex flex-wrap items-center gap-[var(--space-3)]" key={label.id}>
                    <label
                      className="inline-flex cursor-pointer items-center gap-[var(--space-2)] rounded-full border border-line bg-surface px-[var(--space-3)] py-[var(--space-1)] font-[family-name:var(--font-mono)] text-[length:var(--text-xs)] text-fg-muted hover:border-line-strong hover:text-fg"
                      htmlFor={`full-label-${label.id}`}
                    >
                      <Checkbox
                        checked={selected}
                        disabled={!canEdit || saving}
                        id={`full-label-${label.id}`}
                        onChange={() => {
                          const ids = selected
                            ? live.labels
                                .filter((item) => item.id !== label.id)
                                .map((item) => item.id)
                            : [...live.labels.map((item) => item.id), label.id];
                          void save({ labelIds: ids });
                        }}
                      />
                      {label.name}
                    </label>
                    {canEdit ? (
                      <button
                        aria-label={`${t("remove")} ${label.name}`}
                        className="cursor-pointer border-0 bg-transparent p-0 text-inherit"
                        disabled={saving}
                        onClick={() => void removeLabel(label.id)}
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
            {canEdit ? (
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
            ) : null}
          </section>

          <section>
            <CardTitle>{t("links")}</CardTitle>
            {blockedBy && blockedBy.length > 0 ? (
              <p className="mt-[var(--space-3)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger">
                {t("blockedBy", { keys: blockedBy.map((link) => link.issue.key).join(", ") })}
              </p>
            ) : null}

            <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-3)]">
              {live.links.map((link) => (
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
                    <Link
                      className="font-[family-name:var(--font-mono)] text-fg-subtle"
                      href={`/browse/${link.issue.key}`}
                    >
                      {link.issue.key}
                    </Link>
                    <Link href={`/browse/${link.issue.key}`}>{link.issue.title}</Link>
                    <Badge>{t(link.type)}</Badge>
                  </div>
                  {canEdit ? (
                    <Button
                      disabled={saving}
                      onClick={() => void removeLink(link.id)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {t("remove")}
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>

            {canEdit ? (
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
            ) : null}
          </section>

          <section>
            <CardTitle>{t("attachments")}</CardTitle>
            <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-3)]">
              {attachments.map((attachment) => (
                <AttachmentItem attachment={attachment} key={attachment.id} />
              ))}
              {attachments.length === 0 ? (
                <p className="text-fg-subtle">{t("noAttachments")}</p>
              ) : null}
            </div>
            {canEdit ? (
              <Button asChild size="sm" variant="secondary">
                <label className="mt-[var(--space-3)] cursor-pointer">
                  <input
                    className="sr-only"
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
              </Button>
            ) : null}
          </section>

          <section>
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
                {canEdit ? (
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
                        <span className="text-fg-subtle">{formatDateTime(comment.createdAt)}</span>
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
                          {canEdit && !comment.parentCommentId ? (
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
        </div>

        <aside className="issue-props" aria-label={t("properties")}>
          <IssueProperties
            canEdit={canEdit}
            detail={live}
            dueDate={dueDate}
            estimate={estimate}
            idPrefix="full"
            members={members}
            save={save}
            saving={saving}
            setDueDate={setDueDate}
            setEstimate={setEstimate}
            setStartDate={setStartDate}
            sprints={sprints}
            startDate={startDate}
          />
        </aside>
      </div>
    </div>
  );
}
