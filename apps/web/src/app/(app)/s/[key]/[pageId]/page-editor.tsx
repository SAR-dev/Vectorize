"use client";

import type { JSONContent } from "@app/editor";
import { ArrowLeft, Download, History, Save, Trash2 } from "lucide-react";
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
  createdAt: string;
  authorId: string | null;
};

export function PageEditor({
  space,
  page,
  canEdit,
  canDelete,
}: {
  space: { key: string; name: string };
  page: PageData;
  canEdit: boolean;
  canDelete: boolean;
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
                  v{row.version} · {row.title}
                </span>
                <button
                  className="btn btn--sm"
                  onClick={() => void restore(row.version)}
                  type="button"
                >
                  {t("save")}
                </button>
              </div>
            ))}
            {versions.length === 0 ? <p className="subtle">{t("emptyPages")}</p> : null}
          </div>
        </section>
      ) : null}

      <div className={wide ? "page-body page-body--wide" : "page-body"}>
        <RichEditor
          editable={canEdit}
          initialContent={page.body as JSONContent}
          onBlur={() => void save()}
          onChange={(nextBody) => {
            setBody(nextBody);
            revisionRef.current += 1;
            setDirty(true);
          }}
          placeholder={t("untitled")}
        />
      </div>
    </>
  );
}
