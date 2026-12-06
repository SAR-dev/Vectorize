"use client";

import type { JSONContent } from "@app/editor";
import { Avatar, Badge, Button, Card, CardTitle, Field, FieldLabel } from "@app/ui";
import Link from "next/link";
import type { useTranslations } from "next-intl";
import { AttachmentItem } from "@/components/attachment-view";
import { RichEditor } from "@/components/rich-editor";
import type {
  AttachmentRow,
  BacklinkRow,
  CommentRow,
  Heading,
  VersionRow,
} from "./page-editor-helpers";
import { authorName, relativeTime } from "./page-editor-helpers";

type Translator = ReturnType<typeof useTranslations<"spaces">>;

export function VersionHistoryPanel({
  versions,
  canEdit,
  viewingVersion,
  setViewingVersion,
  restore,
  t,
}: {
  versions: VersionRow[];
  canEdit: boolean;
  viewingVersion: VersionRow | null;
  setViewingVersion: (version: VersionRow | null) => void;
  restore: (versionNumber: number) => Promise<void>;
  t: Translator;
}) {
  return (
    <Card className="col-span-full mb-[var(--space-5)] p-[var(--space-6)]">
      <CardTitle>{t("versions")}</CardTitle>
      <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-3)]">
        {versions.map((row) => (
          <div
            className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
            key={row.id}
          >
            <span>
              v{row.version} · {row.title} · {new Date(row.createdAt).toLocaleString()}
            </span>
            <div className="flex flex-wrap items-center gap-[var(--space-3)]">
              <Button
                onClick={() => setViewingVersion(row)}
                size="sm"
                type="button"
                variant="secondary"
              >
                {t("preview")}
              </Button>
              {canEdit ? (
                <Button
                  onClick={() => void restore(row.version)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("restore")}
                </Button>
              ) : null}
            </div>
          </div>
        ))}
        {versions.length === 0 ? <p className="text-fg-subtle">{t("emptyPages")}</p> : null}
      </div>

      {viewingVersion ? (
        <div className="version-preview">
          <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-between">
            <CardTitle>
              v{viewingVersion.version} · {viewingVersion.title}
            </CardTitle>
            <Button onClick={() => setViewingVersion(null)} size="sm" type="button" variant="ghost">
              {t("close")}
            </Button>
          </div>
          <RichEditor
            editable={false}
            initialContent={viewingVersion.body as JSONContent}
            key={viewingVersion.id}
          />
        </div>
      ) : null}
    </Card>
  );
}

export function PageRail({
  headings,
  backlinks,
  rootComments,
  attachments,
  canEdit,
  locale,
  t,
  uploadAttachment,
}: {
  headings: Heading[];
  backlinks: BacklinkRow[];
  rootComments: CommentRow[];
  attachments: AttachmentRow[];
  canEdit: boolean;
  locale: string;
  t: Translator;
  uploadAttachment: (file: File) => void;
}) {
  return (
    <aside aria-label={t("outline")} className="page-rail">
      {headings.length > 0 ? (
        <section className="rail-section">
          <CardTitle>{t("outline")}</CardTitle>
          <ul className="outline-list">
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
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <CardTitle>{t("backlinks")}</CardTitle>
            <Badge>{backlinks.length}</Badge>
          </div>
          <ul className="outline-list">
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

      {rootComments.length > 0 ? (
        <section className="rail-section">
          <div className="flex flex-wrap items-center gap-[var(--space-2)]">
            <CardTitle>{t("comments")}</CardTitle>
            <Badge>{rootComments.length}</Badge>
          </div>
          <ul className="outline-list">
            {rootComments.map((comment) => (
              <li className="rail-comment" key={comment.id}>
                <Avatar
                  name={authorName(comment, t("unknownAuthor"))}
                  size="sm"
                  userId={comment.authorId ?? "unknown"}
                />
                <div className="rail-comment-text">
                  <span>
                    <strong>{authorName(comment, t("unknownAuthor"))}</strong>
                    {" · "}
                    {relativeTime(comment.createdAt, locale)}
                  </span>
                  {comment.bodyText ? (
                    <span className="text-fg-subtle">{comment.bodyText.slice(0, 48)}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {attachments.length > 0 || canEdit ? (
        <section className="rail-section">
          <CardTitle>{t("attachments")}</CardTitle>
          {attachments.length === 0 ? <p className="text-fg-subtle">{t("noAttachments")}</p> : null}
          <ul className="outline-list">
            {attachments.map((attachment) => (
              <li key={attachment.id}>
                <AttachmentItem attachment={attachment} className="attachment-item--rail" />
              </li>
            ))}
          </ul>
          {canEdit ? (
            <Field className="mb-[var(--space-5)]">
              <FieldLabel htmlFor="page-attachment">{t("uploadAttachment")}</FieldLabel>
              <input
                aria-label={t("uploadAttachment")}
                className="file-input"
                id="page-attachment"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void uploadAttachment(file);
                    event.target.value = "";
                  }
                }}
                type="file"
              />
            </Field>
          ) : null}
        </section>
      ) : null}
    </aside>
  );
}
