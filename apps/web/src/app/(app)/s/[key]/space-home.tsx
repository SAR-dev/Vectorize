"use client";

import { findPageTemplate, PAGE_TEMPLATES, type PageTemplateId } from "@app/core/page-templates";
import {
  ChevronDown,
  ChevronUp,
  FileText,
  IndentDecrease,
  IndentIncrease,
  Plus,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type PageRow = {
  id: string;
  spaceId: string;
  parentId: string | null;
  title: string;
  rank: string;
  version: number;
  isTemplate: boolean;
  updatedAt: string;
};

type DeletedRow = {
  id: string;
  spaceId: string;
  parentId: string | null;
  title: string;
  rank: string;
  deletedAt: string | null;
  updatedAt: string;
};

export function SpaceHome({
  space,
  pages,
  deletedPages,
  canCreate,
  canEdit,
  canManage,
}: {
  space: { id: string; key: string; name: string; description: string | null };
  pages: PageRow[];
  deletedPages: DeletedRow[];
  canCreate: boolean;
  canEdit: boolean;
  canManage: boolean;
}) {
  const t = useTranslations("spaces");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  const [templateId, setTemplateId] = useState<PageTemplateId>("blank");

  const childrenOf = (parentId: string | null) =>
    pages
      .filter((page) => page.parentId === parentId)
      .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : 0));

  const byId = new Map(pages.map((page) => [page.id, page]));

  async function createPage(
    parentId: string | null,
    template: PageTemplateId = parentId ? "blank" : templateId,
  ) {
    setPending(true);
    setError(null);

    try {
      const selected = findPageTemplate(template);
      const page = await trpc.pages.create.mutate({
        spaceId: space.id,
        parentId,
        title: parentId ? t("untitled") : t(selected.titleKey),
        body: template === "blank" ? null : (selected.body as unknown as Record<string, unknown>),
      });
      router.push(`/s/${space.key}/${page.id}`);
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create the page");
    } finally {
      setPending(false);
    }
  }

  async function move(
    page: PageRow,
    input: {
      parentId: string | null;
      prevPageId?: string | null;
      nextPageId?: string | null;
    },
  ) {
    if (pending) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      await trpc.pages.move.mutate({
        pageId: page.id,
        parentId: input.parentId,
        prevPageId: input.prevPageId ?? null,
        nextPageId: input.nextPageId ?? null,
      });
      router.refresh();
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : "Could not move the page");
    } finally {
      setPending(false);
    }
  }

  function moveUp(page: PageRow) {
    const siblings = childrenOf(page.parentId);
    const index = siblings.findIndex((row) => row.id === page.id);
    if (index <= 0) {
      return;
    }
    const previous = siblings[index - 1];
    const before = index >= 2 ? siblings[index - 2] : null;
    if (previous) {
      void move(page, {
        parentId: page.parentId,
        prevPageId: before?.id ?? null,
        nextPageId: previous.id,
      });
    }
  }

  function moveDown(page: PageRow) {
    const siblings = childrenOf(page.parentId);
    const index = siblings.findIndex((row) => row.id === page.id);
    if (index < 0 || index >= siblings.length - 1) {
      return;
    }
    const next = siblings[index + 1];
    const after = index + 2 < siblings.length ? siblings[index + 2] : null;
    if (next) {
      void move(page, {
        parentId: page.parentId,
        prevPageId: next.id,
        nextPageId: after?.id ?? null,
      });
    }
  }

  function indent(page: PageRow) {
    const siblings = childrenOf(page.parentId);
    const index = siblings.findIndex((row) => row.id === page.id);
    const previous = index > 0 ? siblings[index - 1] : null;
    if (previous) {
      void move(page, { parentId: previous.id });
    }
  }

  function outdent(page: PageRow) {
    const parent = page.parentId ? byId.get(page.parentId) : null;
    if (!parent) {
      return;
    }
    void move(page, { parentId: parent.parentId, prevPageId: parent.id });
  }

  function dropOn(target: PageRow) {
    const dragged = draggedId ? byId.get(draggedId) : null;
    setDraggedId(null);
    if (!dragged || dragged.id === target.id) {
      return;
    }

    if (dragged.parentId !== target.parentId) {
      void move(dragged, { parentId: target.id });
      return;
    }

    const siblings = childrenOf(target.parentId);
    const index = siblings.findIndex((row) => row.id === target.id);
    const after = index >= 0 && index + 1 < siblings.length ? siblings[index + 1] : null;
    void move(dragged, {
      parentId: target.parentId,
      prevPageId: target.id,
      nextPageId: after?.id ?? null,
    });
  }

  async function restoreDeleted(pageId: string) {
    setPending(true);
    setError(null);

    try {
      await trpc.pages.restore.mutate({ pageId });
      router.refresh();
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : "Could not restore the page");
    } finally {
      setPending(false);
    }
  }

  async function purgeDeleted(pageId: string) {
    if (!window.confirm(t("purgeConfirm"))) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      await trpc.pages.purge.mutate({ pageId });
      router.refresh();
    } catch (purgeError) {
      setError(purgeError instanceof Error ? purgeError.message : "Could not delete the page");
    } finally {
      setPending(false);
    }
  }

  function renderTree(parentId: string | null, depth = 0): React.ReactNode {
    return childrenOf(parentId).map((page) => (
      <div key={page.id}>
        <div
          className={`page-tree-row${draggedId === page.id ? " is-dragging" : ""}`}
          draggable={canEdit}
          role="treeitem"
          tabIndex={0}
          onDragEnd={() => setDraggedId(null)}
          onDragOver={(event) => {
            if (canEdit) event.preventDefault();
          }}
          onDragStart={() => setDraggedId(page.id)}
          onDrop={() => dropOn(page)}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
        >
          <Link className="page-tree-link" href={`/s/${space.key}/${page.id}`}>
            <FileText className="nav-icon" aria-hidden="true" />
            <span>{page.title || t("untitled")}</span>
          </Link>
          {canEdit ? (
            <div className="page-tree-actions">
              <button
                aria-label={`${t("moveUp")}: ${page.title}`}
                className="btn btn--ghost btn--sm"
                disabled={pending}
                onClick={() => moveUp(page)}
                type="button"
              >
                <ChevronUp className="nav-icon" aria-hidden="true" />
              </button>
              <button
                aria-label={`${t("moveDown")}: ${page.title}`}
                className="btn btn--ghost btn--sm"
                disabled={pending}
                onClick={() => moveDown(page)}
                type="button"
              >
                <ChevronDown className="nav-icon" aria-hidden="true" />
              </button>
              <button
                aria-label={`${t("indent")}: ${page.title}`}
                className="btn btn--ghost btn--sm"
                disabled={pending}
                onClick={() => indent(page)}
                type="button"
              >
                <IndentIncrease className="nav-icon" aria-hidden="true" />
              </button>
              <button
                aria-label={`${t("outdent")}: ${page.title}`}
                className="btn btn--ghost btn--sm"
                disabled={pending}
                onClick={() => outdent(page)}
                type="button"
              >
                <IndentDecrease className="nav-icon" aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {canCreate ? (
            <button
              aria-label={`${t("newPage")}: ${page.title}`}
              className="btn btn--ghost btn--sm"
              disabled={pending}
              onClick={() => void createPage(page.id)}
              type="button"
            >
              <Plus className="nav-icon" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {renderTree(page.id, depth + 1)}
      </div>
    ));
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent mono">{space.key}</span>
            <h1 className="h1">{space.name}</h1>
          </div>
          <p className="sub">{space.description ?? t("subtitle")}</p>
        </div>
        <div className="row">
          <a className="btn btn--sm" href={`/api/spaces/${space.key}/export`}>
            {t("exportSpace")}
          </a>
          {canManage ? (
            <Link className="btn btn--sm" href={`/s/${space.key}/settings`}>
              {t("settings")}
            </Link>
          ) : null}
          {canCreate ? (
            <>
              <label className="sr-only" htmlFor="page-template">
                {t("template")}
              </label>
              <select
                className="input"
                id="page-template"
                onChange={(event) => setTemplateId(event.target.value as PageTemplateId)}
                value={templateId}
              >
                {PAGE_TEMPLATES.map((template) => (
                  <option key={template.id} value={template.id}>
                    {t(template.titleKey)}
                  </option>
                ))}
              </select>
              <button
                className="btn btn--primary"
                disabled={pending}
                onClick={() => void createPage(null)}
                type="button"
              >
                <Plus className="nav-icon" aria-hidden="true" />
                {t("newPage")}
              </button>
            </>
          ) : null}
        </div>
      </div>

      {canManage && deletedPages.length > 0 ? (
        <div className="row" style={{ justifyContent: "flex-end", marginBottom: "var(--space-3)" }}>
          <button
            className="btn btn--sm"
            onClick={() => setShowTrash((value) => !value)}
            type="button"
          >
            <Trash2 className="nav-icon" aria-hidden="true" />
            {t("trash")} ({deletedPages.length})
          </button>
        </div>
      ) : null}

      {showTrash && canManage ? (
        <section className="card card--wide" style={{ marginBottom: "var(--space-5)" }}>
          <h2 className="card-title">{t("trash")}</h2>
          <p className="subtle">{t("trashCopy")}</p>
          <div className="stack" style={{ marginTop: "var(--space-3)" }}>
            {deletedPages.map((page) => (
              <div className="list-row" key={page.id}>
                <span>
                  <strong>{page.title || t("untitled")}</strong>
                  <span className="subtle">
                    {" "}
                    · {page.deletedAt ? new Date(page.deletedAt).toLocaleDateString() : ""}
                  </span>
                </span>
                <div className="row">
                  <button
                    className="btn btn--sm"
                    disabled={pending}
                    onClick={() => void restoreDeleted(page.id)}
                    type="button"
                  >
                    {t("restore")}
                  </button>
                  <button
                    className="btn btn--ghost btn--sm"
                    disabled={pending}
                    onClick={() => void purgeDeleted(page.id)}
                    type="button"
                  >
                    {t("purge")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      <section className="card card--wide">
        <h2 className="card-title">{t("pages")}</h2>
        {pages.length === 0 ? <p className="subtle">{t("emptyPages")}</p> : null}
        <div className="page-tree" role="tree">
          {renderTree(null)}
        </div>
      </section>
    </>
  );
}
