"use client";

import type { JSONContent } from "@app/editor";
import { ArrowLeft, Bell, BellOff, Download, History, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { RichEditor } from "@/components/rich-editor";
import { trpc } from "@/lib/trpc";

const IDLE_SNAPSHOT_MS = 5 * 60 * 1000;

type PageData = {
  id: string;
  spaceId: string;
  parentId: string | null;
  title: string;
  body: Record<string, unknown>;
  bodyText: string;
  rank: string;
  version: number;
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

type VersionRow = {
  id: string;
  version: number;
  title: string;
  body: Record<string, unknown>;
  createdAt: string;
  authorId: string | null;
};

type Heading = {
  key: string;
  level: number;
  text: string;
};

function nodeText(node: JSONContent): string {
  const own = typeof node.text === "string" ? node.text : "";
  return `${own}${(node.content ?? []).map(nodeText).join("")}`;
}

function collectHeadings(doc: JSONContent | null): Heading[] {
  const headings: Heading[] = [];

  function visit(node: JSONContent) {
    if (node.type === "heading") {
      const text = nodeText(node).trim();
      if (text) {
        headings.push({
          key: `heading-${headings.length}`,
          level: Number(node.attrs?.level ?? 1),
          text,
        });
      }
      return;
    }

    for (const child of node.content ?? []) {
      visit(child);
    }
  }

  if (doc) {
    visit(doc);
  }

  return headings;
}

type BacklinkRow = {
  id: string;
  title: string;
  spaceKey: string;
  spaceName: string;
};

type AttachmentRow = {
  id: string;
  filename: string;
  mime: string;
  size: number;
};

type CommentRow = {
  id: string;
  parentCommentId: string | null;
  authorId: string | null;
  authorName: string | null;
  authorEmail: string | null;
  bodyText: string;
  resolvedAt: string | null;
  createdAt: string;
  canDelete: boolean;
  canResolve: boolean;
};

export function PageEditor({
  space,
  page,
  canEdit,
  canDelete,
  canComment,
}: {
  space: { key: string; name: string };
  page: PageData;
  canEdit: boolean;
  canDelete: boolean;
  canComment: boolean;
}) {
  const t = useTranslations("spaces");
  const router = useRouter();
  const [title, setTitle] = useState(page.title);
  const [body, setBody] = useState<JSONContent | null>(page.body as JSONContent);
  const [version, setVersion] = useState(page.version);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [versions, setVersions] = useState<VersionRow[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [viewingVersion, setViewingVersion] = useState<VersionRow | null>(null);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [backlinks, setBacklinks] = useState<BacklinkRow[]>([]);
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [watching, setWatching] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [commentError, setCommentError] = useState<string | null>(null);
  const [snapshotPending, setSnapshotPending] = useState(false);
  const [wide, setWide] = useState(false);
  const [conflictVersion, setConflictVersion] = useState<number | null>(null);
  const pendingRef = useRef(false);
  const revisionRef = useRef(0);

  useEffect(() => {
    pendingRef.current = snapshotPending;
  }, [snapshotPending]);

  const loadVersions = useCallback(async () => {
    try {
      setVersions(await trpc.pages.versions.query({ pageId: page.id }));
    } catch {
      // History is optional for viewers; the editor still works.
    }
  }, [page.id]);

  useEffect(() => {
    void loadVersions();
  }, [loadVersions]);

  const loadComments = useCallback(async () => {
    try {
      setComments(await trpc.pages.comments.query({ pageId: page.id }));
    } catch {
      // A viewer without comment access still sees the page itself.
    }
  }, [page.id]);

  useEffect(() => {
    void loadComments();
  }, [loadComments]);

  const loadBacklinks = useCallback(async () => {
    try {
      setBacklinks(await trpc.pages.backlinks.query({ pageId: page.id }));
    } catch {
      // Backlinks are additive; a failure must not block the page.
    }
  }, [page.id]);

  useEffect(() => {
    void loadBacklinks();
  }, [loadBacklinks]);

  const loadAttachments = useCallback(async () => {
    try {
      setAttachments(await trpc.pages.attachments.query({ pageId: page.id }));
    } catch {
      // Attachments are additive; a failure must not block the page.
    }
  }, [page.id]);

  useEffect(() => {
    void loadAttachments();
  }, [loadAttachments]);

  const loadWatchState = useCallback(async () => {
    try {
      const state = await trpc.pages.watchState.query({ pageId: page.id });
      setWatching(state.watching);
    } catch {
      // Watching is additive; failure leaves the button in its default state.
    }
  }, [page.id]);

  useEffect(() => {
    void loadWatchState();
  }, [loadWatchState]);

  async function toggleWatch() {
    try {
      const state = await trpc.pages.watch.mutate({ pageId: page.id, watching: !watching });
      setWatching(state.watching);
    } catch (watchError) {
      setError(watchError instanceof Error ? watchError.message : "Could not update watching");
    }
  }

  async function uploadAttachment(file: File) {
    if (!file) {
      return;
    }

    setCommentError(null);
    const body = new FormData();
    body.append("file", file);
    body.append("pageId", page.id);

    try {
      const response = await fetch("/api/files/upload", { method: "POST", body });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "Could not upload the file");
      }
      await loadAttachments();
    } catch (uploadError) {
      setCommentError(
        uploadError instanceof Error ? uploadError.message : "Could not upload the file",
      );
    }
  }

  const save = useCallback(
    async (nextTitle = title, nextBody = body, baseVersion = version) => {
      if (!canEdit || saving || !dirty) {
        return;
      }

      setSaving(true);
      setError(null);
      const revision = revisionRef.current;

      try {
        const updated = await trpc.pages.update.mutate({
          pageId: page.id,
          version: baseVersion,
          title: nextTitle,
          body: nextBody,
          bodyText: undefined,
        });
        setVersion(updated.version);
        if (revisionRef.current === revision) {
          setDirty(false);
        }
        setConflictVersion(null);
        setSnapshotPending(true);
        setNotice(t("saved"));
        await loadVersions();
        router.refresh();
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : "Could not save the page");

        try {
          const latest = await trpc.pages.get.query({ pageId: page.id });
          if (latest.version !== baseVersion) {
            setConflictVersion(latest.version);
          }
        } catch {
          // Keep the local draft; the banner appears only when the server is reachable.
        }
      } finally {
        setSaving(false);
      }
    },
    [body, canEdit, dirty, loadVersions, page.id, router, saving, t, title, version],
  );

  async function overwrite() {
    if (conflictVersion === null) {
      return;
    }

    setConflictVersion(null);
    await save(title, body, conflictVersion);
  }

  useEffect(() => {
    if (!dirty || !canEdit) {
      return;
    }

    const timer = setTimeout(() => {
      void save();
    }, 2000);
    return () => clearTimeout(timer);
  }, [canEdit, dirty, save]);

  useEffect(() => {
    if (!canEdit || !snapshotPending) {
      return;
    }

    const timer = setTimeout(() => {
      void (async () => {
        try {
          await trpc.pages.snapshot.mutate({ pageId: page.id });
          setSnapshotPending(false);
          await loadVersions();
        } catch {
          // The next edit or leave retries; a failed idle snapshot must not block editing.
        }
      })();
    }, IDLE_SNAPSHOT_MS);

    return () => clearTimeout(timer);
  }, [canEdit, loadVersions, page.id, snapshotPending]);

  useEffect(() => {
    function snapshotOnLeave() {
      if (!pendingRef.current) {
        return;
      }
      pendingRef.current = false;
      void trpc.pages.snapshot.mutate({ pageId: page.id }).catch(() => undefined);
    }

    window.addEventListener("pagehide", snapshotOnLeave);
    return () => {
      window.removeEventListener("pagehide", snapshotOnLeave);
      snapshotOnLeave();
    };
  }, [page.id]);

  async function exportMarkdown() {
    try {
      const markdown = await trpc.pages.exportMarkdown.query({ pageId: page.id });
      const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${title || "page"}.md`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : "Could not export the page");
    }
  }

  async function snapshot() {
    try {
      await trpc.pages.snapshot.mutate({ pageId: page.id });
      setSnapshotPending(false);
      setNotice(t("snapshot"));
      await loadVersions();
    } catch (snapshotError) {
      setError(snapshotError instanceof Error ? snapshotError.message : "Could not save a version");
    }
  }

  async function remove() {
    try {
      await trpc.pages.delete.mutate({ pageId: page.id });
      router.push(`/s/${space.key}`);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the page");
    }
  }

  async function restore(versionNumber: number) {
    try {
      const restored = await trpc.pages.restoreVersion.mutate({
        pageId: page.id,
        version: versionNumber,
      });
      setTitle(restored.title);
      setBody(restored.body as JSONContent);
      setVersion(restored.version);
      setNotice(t("saved"));
      setShowVersions(false);
      await loadVersions();
      router.refresh();
    } catch (restoreError) {
      setError(
        restoreError instanceof Error ? restoreError.message : "Could not restore the version",
      );
    }
  }

  async function addComment(parentCommentId: string | null, text: string) {
    if (!text.trim()) {
      return;
    }

    setCommentError(null);

    try {
      await trpc.pages.comment.mutate({
        pageId: page.id,
        bodyText: text.trim(),
        parentCommentId,
      });
      if (parentCommentId) {
        setReplyText("");
        setReplyTo(null);
      } else {
        setCommentText("");
      }
      await loadComments();
    } catch (commentFailure) {
      setCommentError(
        commentFailure instanceof Error ? commentFailure.message : "Could not add the comment",
      );
    }
  }

  async function toggleResolved(comment: CommentRow) {
    setCommentError(null);

    try {
      await trpc.pages.resolveComment.mutate({
        commentId: comment.id,
        resolved: !comment.resolvedAt,
      });
      await loadComments();
    } catch (resolveFailure) {
      setCommentError(
        resolveFailure instanceof Error ? resolveFailure.message : "Could not update the comment",
      );
    }
  }

  async function removeComment(commentId: string) {
    setCommentError(null);

    try {
      await trpc.pages.deleteComment.mutate({ commentId });
      await loadComments();
    } catch (deleteFailure) {
      setCommentError(
        deleteFailure instanceof Error ? deleteFailure.message : "Could not delete the comment",
      );
    }
  }

  const headings = collectHeadings((body ?? page.body) as JSONContent);
  const rootComments = comments.filter((comment) => !comment.parentCommentId);
  const repliesFor = (commentId: string) =>
    comments.filter((comment) => comment.parentCommentId === commentId);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent mono">{space.key}</span>
            <Link className="sub" href={`/s/${space.key}`}>
              <ArrowLeft className="nav-icon" aria-hidden="true" />
              {t("backToSpace")}
            </Link>
          </div>
          <input
            aria-label={t("pageTitle")}
            className="page-title-input"
            disabled={!canEdit}
            onBlur={() => {
              if (title.trim() && title !== page.title) {
                void save(title, body);
              }
            }}
            onChange={(event) => {
              setTitle(event.target.value);
              revisionRef.current += 1;
              setDirty(true);
            }}
            value={title}
          />
        </div>
        <div className="row">
          <button className="btn btn--sm" onClick={() => void toggleWatch()} type="button">
            {watching ? (
              <BellOff className="nav-icon" aria-hidden="true" />
            ) : (
              <Bell className="nav-icon" aria-hidden="true" />
            )}
            {watching ? t("unwatch") : t("watch")}
          </button>
          <button
            aria-pressed={wide}
            className="btn btn--sm"
            onClick={() => setWide((value) => !value)}
            title={t("readingWidth")}
            type="button"
          >
            {wide ? t("normal") : t("wide")}
          </button>
          <button
            className="btn btn--sm"
            onClick={() => setShowVersions((value) => !value)}
            type="button"
          >
            <History className="nav-icon" aria-hidden="true" />
            {t("versions")}
          </button>
          <button className="btn btn--sm" onClick={() => void exportMarkdown()} type="button">
            <Download className="nav-icon" aria-hidden="true" />
            {t("export")}
          </button>
          {canEdit ? (
            <button className="btn btn--sm" onClick={() => void snapshot()} type="button">
              <Save className="nav-icon" aria-hidden="true" />
              {t("snapshot")}
            </button>
          ) : null}
          {canDelete ? (
            <button className="btn btn--ghost btn--sm" onClick={() => void remove()} type="button">
              <Trash2 className="nav-icon" aria-hidden="true" />
              {t("delete")}
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
      {conflictVersion !== null ? (
        <div className="notice notice--warning" role="alert">
          <div className="row" style={{ justifyContent: "space-between", gap: "var(--space-4)" }}>
            <span>{t("conflict")}</span>
            <div className="row">
              <button className="btn btn--sm" onClick={() => void overwrite()} type="button">
                {t("overwrite")}
              </button>
              <button
                className="btn btn--sm"
                onClick={() => window.location.reload()}
                type="button"
              >
                {t("refresh")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {notice && !error ? (
        <p className="badge badge--success" role="status">
          {notice}
        </p>
      ) : null}

      {showVersions ? (
        <section className="card card--wide" style={{ marginBottom: "var(--space-5)" }}>
          <h2 className="card-title">{t("versions")}</h2>
          <div className="stack" style={{ marginTop: "var(--space-3)" }}>
            {versions.map((row) => (
              <div className="list-row" key={row.id}>
                <span>
                  v{row.version} · {row.title} · {new Date(row.createdAt).toLocaleString()}
                </span>
                <div className="row">
                  <button
                    className="btn btn--sm"
                    onClick={() => setViewingVersion(row)}
                    type="button"
                  >
                    {t("preview")}
                  </button>
                  {canEdit ? (
                    <button
                      className="btn btn--sm"
                      onClick={() => void restore(row.version)}
                      type="button"
                    >
                      {t("restore")}
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
            {versions.length === 0 ? <p className="subtle">{t("emptyPages")}</p> : null}
          </div>

          {viewingVersion ? (
            <div className="version-preview">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <h3 className="card-title">
                  v{viewingVersion.version} · {viewingVersion.title}
                </h3>
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => setViewingVersion(null)}
                  type="button"
                >
                  {t("close")}
                </button>
              </div>
              <RichEditor
                editable={false}
                initialContent={viewingVersion.body as JSONContent}
                key={viewingVersion.id}
              />
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="page-layout">
        <div className={wide ? "page-body page-body--wide" : "page-body"}>
          <RichEditor
            editable={canEdit}
            initialContent={page.body as JSONContent}
            uploadTarget={{ pageId: page.id }}
            onBlur={() => void save()}
            onChange={(nextBody) => {
              setBody(nextBody);
              revisionRef.current += 1;
              setDirty(true);
            }}
            placeholder={t("untitled")}
          />
        </div>

        <aside aria-label={t("comments")} className="page-rail">
          {headings.length > 0 ? (
            <section className="rail-section">
              <h2 className="card-title">{t("outline")}</h2>
              <ul className="outline">
                {headings.map((heading) => (
                  <li
                    className={`outline-item outline-item--${Math.min(heading.level, 3)}`}
                    key={heading.key}
                  >
                    {heading.text}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {backlinks.length > 0 ? (
            <section className="rail-section">
              <h2 className="card-title">{t("backlinks")}</h2>
              <ul className="outline">
                {backlinks.map((link) => (
                  <li className="outline-item" key={link.id}>
                    <Link href={`/s/${link.spaceKey}/${link.id}`}>
                      {link.title} · {link.spaceName}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {attachments.length > 0 || canEdit ? (
            <section className="rail-section">
              <h2 className="card-title">{t("attachments")}</h2>
              {attachments.length === 0 ? <p className="subtle">{t("noAttachments")}</p> : null}
              <ul className="outline">
                {attachments.map((attachment) => (
                  <li className="outline-item" key={attachment.id}>
                    <a href={`/api/files/${attachment.id}`}>
                      {attachment.filename}
                      <span className="subtle">
                        {" "}
                        · {Math.max(1, Math.ceil(attachment.size / 1024))} KB
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              {canEdit ? (
                <label className="field">
                  <span className="label">{t("uploadAttachment")}</span>
                  <input
                    aria-label={t("uploadAttachment")}
                    className="input"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) {
                        void uploadAttachment(file);
                        event.target.value = "";
                      }
                    }}
                    type="file"
                  />
                </label>
              ) : null}
            </section>
          ) : null}

          <section className="rail-section">
            <h2 className="card-title">{t("comments")}</h2>

            {commentError ? (
              <p className="notice notice--danger" role="alert">
                {commentError}
              </p>
            ) : null}

            {rootComments.length === 0 ? <p className="subtle">{t("noComments")}</p> : null}

            <div className="stack">
              {rootComments.map((comment) => (
                <article
                  className={`comment${comment.resolvedAt ? " comment--resolved" : ""}`}
                  key={comment.id}
                >
                  <div className="comment-head">
                    <strong>
                      {comment.authorName ?? comment.authorEmail ?? t("unknownAuthor")}
                    </strong>
                    <span className="subtle">
                      {new Date(comment.createdAt).toLocaleString()}
                      {comment.resolvedAt ? ` · ${t("resolved")}` : ""}
                    </span>
                  </div>
                  {comment.bodyText ? (
                    <p className="comment-body">{comment.bodyText}</p>
                  ) : (
                    <p className="subtle">{t("commentDeleted")}</p>
                  )}

                  <div className="row">
                    {canComment && !comment.resolvedAt ? (
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                          setReplyTo(comment.id);
                          setReplyText("");
                        }}
                        type="button"
                      >
                        {t("reply")}
                      </button>
                    ) : null}
                    {comment.canResolve ? (
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => void toggleResolved(comment)}
                        type="button"
                      >
                        {comment.resolvedAt ? t("unresolve") : t("resolve")}
                      </button>
                    ) : null}
                    {comment.canDelete ? (
                      <button
                        className="btn btn--ghost btn--sm"
                        onClick={() => void removeComment(comment.id)}
                        type="button"
                      >
                        {t("deleteComment")}
                      </button>
                    ) : null}
                  </div>

                  {repliesFor(comment.id).map((reply) => (
                    <div className="comment comment--reply" key={reply.id}>
                      <div className="comment-head">
                        <strong>
                          {reply.authorName ?? reply.authorEmail ?? t("unknownAuthor")}
                        </strong>
                        <span className="subtle">{new Date(reply.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="comment-body">{reply.bodyText}</p>
                      {reply.canDelete ? (
                        <button
                          className="btn btn--ghost btn--sm"
                          onClick={() => void removeComment(reply.id)}
                          type="button"
                        >
                          {t("deleteComment")}
                        </button>
                      ) : null}
                    </div>
                  ))}

                  {replyTo === comment.id ? (
                    <form
                      className="comment-form"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void addComment(comment.id, replyText);
                      }}
                    >
                      <textarea
                        aria-label={`${t("reply")}: ${comment.bodyText.slice(0, 40)}`}
                        className="input"
                        onChange={(event) => setReplyText(event.target.value)}
                        rows={2}
                        value={replyText}
                      />
                      <div className="row">
                        <button
                          className="btn btn--sm"
                          onClick={() => setReplyTo(null)}
                          type="button"
                        >
                          {t("cancel")}
                        </button>
                        <button className="btn btn--primary btn--sm" type="submit">
                          {t("post")}
                        </button>
                      </div>
                    </form>
                  ) : null}
                </article>
              ))}
            </div>

            {canComment ? (
              <form
                className="comment-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void addComment(null, commentText);
                }}
              >
                <textarea
                  aria-label={t("addComment")}
                  className="input"
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder={t("commentPlaceholder")}
                  rows={3}
                  value={commentText}
                />
                <button
                  className="btn btn--primary btn--sm"
                  disabled={!commentText.trim()}
                  type="submit"
                >
                  {t("post")}
                </button>
              </form>
            ) : null}
          </section>
        </aside>
      </div>
    </>
  );
}
