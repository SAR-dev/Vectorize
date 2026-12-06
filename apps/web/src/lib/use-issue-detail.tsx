"use client";

import type { JSONContent } from "@app/editor";
import { TRPCClientError } from "@trpc/client";
import { Bug, CheckSquare, Layers, ListTree } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { IssueDetail, IssueEvent, ProjectLabel } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";

export type IssueType = IssueDetail["type"];
export type IssuePriority = IssueDetail["priority"];
export type LinkType = "blocks" | "relates" | "duplicates";

export type AttachmentRow = {
  id: string;
  filename: string;
  mime: string;
  size: number;
  createdAt: Date;
};

export type CommentRow = {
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

export type AllowedTransitionRow = {
  id: string;
  name: string;
  category: string;
  color: string | null;
};

export type Patch = {
  title?: string;
  body?: Record<string, unknown> | null;
  bodyText?: string;
  issueTypeId?: string | null;
  fieldValues?: Array<{ fieldId: string; value: unknown }>;
  assigneeId?: string | null;
  priority?: IssuePriority;
  estimate?: string | null;
  remainingEstimate?: string | null;
  startDate?: string | null;
  dueDate?: string | null;
  sprintId?: string | null;
  componentId?: string | null;
  fixVersionId?: string | null;
  affectsVersionId?: string | null;
  securityLevelId?: string | null;
  labelIds?: string[];
};

function isConflict(error: unknown): boolean {
  return error instanceof TRPCClientError && error.data?.code === "CONFLICT";
}

/**
 * Shared issue detail state for the side panel and the full page: loading, editable fields,
 * comments, links, attachments, watching, and the draft-preservation conflict flow.
 */
export function useIssueDetail({
  issueId,
  labels,
  onSaved,
  onRemoved,
}: {
  issueId: string;
  labels: ProjectLabel[];
  onSaved?: () => void;
  onRemoved?: () => void;
}) {
  const t = useTranslations("issues");
  const [detail, setDetail] = useState<IssueDetail | null>(null);
  const [events, setEvents] = useState<IssueEvent[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [transitions, setTransitions] = useState<AllowedTransitionRow[]>([]);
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
        const [nextDetail, nextEvents, nextComments, nextWatch, nextAttachments, nextTransitions] =
          await Promise.all([
            trpc.issues.get.query({ issueId }),
            trpc.issues.events.query({ issueId }),
            trpc.comments.list.query({ issueId }),
            trpc.comments.watchState.query({ issueId }),
            trpc.attachments.list.query({ issueId }),
            trpc.issues.transitions.query({ issueId }),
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
        setTransitions(nextTransitions);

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
      onSaved?.();
    } catch (labelError) {
      setError(labelError instanceof Error ? labelError.message : "Could not delete the label");
    } finally {
      setSaving(false);
    }
  }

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

      setDetail((current) => {
        if (!current) {
          return current;
        }

        const { fieldValues, ...rest } = patch;
        const next = {
          ...current,
          ...rest,
          version: result.version,
          updatedAt: result.updatedAt,
        };

        if (fieldValues) {
          const byId = new Map(current.fieldValues.map((row) => [row.field.id, row]));
          for (const entry of fieldValues) {
            const existing = byId.get(entry.fieldId);
            if (existing) {
              byId.set(entry.fieldId, { ...existing, value: entry.value });
            }
          }
          next.fieldValues = [...byId.values()];
        }

        return next;
      });
      setConflict(false);
      setNotice(t("saved"));
      onSaved?.();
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
      onSaved?.();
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
      onSaved?.();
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
      onSaved?.();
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
      onSaved?.();
      onRemoved?.();
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Could not delete the issue");
    } finally {
      setSaving(false);
    }
  }

  function refreshWithDraftPreserved() {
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
  }

  const blockedBy = detail?.links.filter(
    (link) => link.type === "blocks" && link.direction === "incoming",
  );

  return {
    addComment,
    addLabel,
    addLink,
    attachments,
    blockedBy,
    commentBody,
    commentText,
    comments,
    composerKey,
    conflict,
    description,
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
    removeLabel,
    removeLink,
    replyTo,
    save,
    saveComment,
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
  };
}

export function TypeIcon({ type }: { type: IssueType }) {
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

export function formatBytes(value: number): string {
  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
