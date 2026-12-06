"use client";

import { findPageTemplate, PAGE_TEMPLATES, type PageTemplateId } from "@app/core/page-templates";
import { Button, Card, CardDescription, CardTitle, IconButton, PageHeader, Select } from "@app/ui";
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
import "./space.css";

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
            <FileText className="size-4 shrink-0" aria-hidden="true" />
            <span>{page.title || t("untitled")}</span>
          </Link>
          {canEdit ? (
            <div className="page-tree-actions">
              <IconButton
                label={`${t("moveUp")}: ${page.title}`}
                disabled={pending}
                onClick={() => moveUp(page)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <ChevronUp aria-hidden="true" />
              </IconButton>
              <IconButton
                label={`${t("moveDown")}: ${page.title}`}
                disabled={pending}
                onClick={() => moveDown(page)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <ChevronDown aria-hidden="true" />
              </IconButton>
              <IconButton
                label={`${t("indent")}: ${page.title}`}
                disabled={pending}
                onClick={() => indent(page)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <IndentIncrease aria-hidden="true" />
              </IconButton>
              <IconButton
                label={`${t("outdent")}: ${page.title}`}
                disabled={pending}
                onClick={() => outdent(page)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <IndentDecrease aria-hidden="true" />
              </IconButton>
            </div>
          ) : null}
          {canCreate ? (
            <IconButton
              label={`${t("newPage")}: ${page.title}`}
              disabled={pending}
              onClick={() => void createPage(page.id)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Plus aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
        {renderTree(page.id, depth + 1)}
      </div>
    ));
  }

  return (
    <>
      <PageHeader
        actions={
          <div className="flex items-center gap-[var(--space-3)] flex-nowrap">
            <Button asChild size="sm" variant="secondary">
              <a href={`/api/spaces/${space.key}/export`}>{t("exportSpace")}</a>
            </Button>
            {canCreate ? (
              <>
                <label className="sr-only" htmlFor="page-template">
                  {t("template")}
                </label>
                <Select
                  className="w-auto"
                  id="page-template"
                  onChange={(event) => setTemplateId(event.target.value as PageTemplateId)}
                  value={templateId}
                >
                  {PAGE_TEMPLATES.map((template) => (
                    <option key={template.id} value={template.id}>
                      {t(template.titleKey)}
                    </option>
                  ))}
                </Select>
                <Button
                  disabled={pending}
                  onClick={() => void createPage(null)}
                  type="button"
                  variant="primary"
                >
                  <Plus aria-hidden="true" />
                  {t("newPage")}
                </Button>
              </>
            ) : null}
          </div>
        }
        description={space.description ?? t("subtitle")}
        eyebrow={space.key}
        title={space.name}
      />

      {canManage && deletedPages.length > 0 ? (
        <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-end space-trash-bar">
          <Button
            onClick={() => setShowTrash((value) => !value)}
            size="sm"
            type="button"
            variant="secondary"
          >
            <Trash2 aria-hidden="true" />
            {t("trash")} ({deletedPages.length})
          </Button>
        </div>
      ) : null}

      {showTrash && canManage ? (
        <Card className="space-trash-card p-[var(--space-6)]">
          <CardTitle>{t("trash")}</CardTitle>
          <CardDescription className="mt-[var(--space-2)]">{t("trashCopy")}</CardDescription>
          <div className="flex flex-col gap-[var(--space-4)] space-trash-list">
            {deletedPages.map((page) => (
              <div
                className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                key={page.id}
              >
                <span>
                  <strong>{page.title || t("untitled")}</strong>
                  <span className="text-fg-subtle">
                    {" "}
                    · {page.deletedAt ? new Date(page.deletedAt).toLocaleDateString() : ""}
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                  <Button
                    disabled={pending}
                    onClick={() => void restoreDeleted(page.id)}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {t("restore")}
                  </Button>
                  <Button
                    disabled={pending}
                    onClick={() => void purgeDeleted(page.id)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {t("purge")}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <Card className="p-[var(--space-6)]">
        <CardTitle>{t("pages")}</CardTitle>
        {pages.length === 0 ? (
          <CardDescription className="mt-[var(--space-2)]">{t("emptyPages")}</CardDescription>
        ) : null}
        <div className="page-tree" role="tree">
          {renderTree(null)}
        </div>
      </Card>
    </>
  );
}
