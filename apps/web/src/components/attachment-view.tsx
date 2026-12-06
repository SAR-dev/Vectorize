"use client";

import { buttonVariants, Dialog, DialogContent, DialogTitle } from "@app/ui";
import {
  Download,
  ExternalLink,
  Eye,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import "./attachment-view.css";

export type AttachmentView = {
  id: string;
  filename: string;
  mime: string;
  size?: number;
};

const TEXT_MIME = /^(text\/|application\/(json|xml|x-yaml|yaml|javascript|sql|toml))/i;
const MAX_TEXT_PREVIEW_BYTES = 1_000_000;

export function isPreviewable(mime: string): boolean {
  return (
    isImage(mime) ||
    mime === "application/pdf" ||
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    TEXT_MIME.test(mime)
  );
}

function isImage(mime: string): boolean {
  return mime.startsWith("image/") && mime !== "image/svg+xml";
}

function iconFor(mime: string) {
  if (isImage(mime)) return FileImage;
  if (mime.startsWith("video/")) return FileVideo;
  if (mime.startsWith("audio/")) return FileAudio;
  if (mime.includes("spreadsheet") || mime.includes("excel") || mime === "text/csv")
    return FileSpreadsheet;
  if (mime.includes("zip") || mime.includes("tar") || mime.includes("compressed"))
    return FileArchive;
  if (TEXT_MIME.test(mime) || mime.includes("javascript")) return FileCode;
  return FileText;
}

export function AttachmentThumb({ attachment }: { attachment: AttachmentView }) {
  if (isImage(attachment.mime)) {
    return (
      // biome-ignore lint/performance/noImgElement: attachment bytes are served by the app, not the Next image optimizer
      <img
        alt=""
        className="attachment-thumb"
        height={40}
        loading="lazy"
        src={`/api/files/${attachment.id}`}
        width={40}
      />
    );
  }

  const Icon = iconFor(attachment.mime);
  return (
    <span className="attachment-thumb attachment-thumb--icon">
      <Icon aria-hidden="true" className="size-4 shrink-0" />
    </span>
  );
}

function formatBytes(size: number | undefined): string {
  if (!size || size <= 0) {
    return "";
  }
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentItem({
  attachment,
  className = "list-row",
}: {
  attachment: AttachmentView;
  className?: string;
}) {
  const t = useTranslations("issues");
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewable = isPreviewable(attachment.mime);
  const isText = TEXT_MIME.test(attachment.mime);

  useEffect(() => {
    if (!open || !isText) {
      return;
    }
    if ((attachment.size ?? 0) > MAX_TEXT_PREVIEW_BYTES) {
      setError(t("previewTooLarge"));
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setText(null);
    fetch(`/api/files/${attachment.id}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not load the file");
        }
        return response.text();
      })
      .then((body) => setText(body))
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : t("previewUnavailable"));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [open, isText, attachment.id, attachment.size, t]);

  return (
    <>
      <div className={`attachment-item ${className}`}>
        <button
          className="attachment-main"
          disabled={!previewable}
          onClick={() => setOpen(true)}
          type="button"
        >
          <AttachmentThumb attachment={attachment} />
          <span className="attachment-name">
            <strong>{attachment.filename}</strong>
            <span className="text-fg-subtle">{formatBytes(attachment.size)}</span>
          </span>
        </button>
        <div className="flex flex-wrap items-center gap-[var(--space-3)] attachment-actions">
          {previewable ? (
            <button
              className={buttonVariants({ variant: "ghost", size: "sm" })}
              onClick={() => setOpen(true)}
              type="button"
            >
              <Eye className="size-4 shrink-0" aria-hidden="true" />
              {t("preview")}
            </button>
          ) : null}
          <a
            className={buttonVariants({ variant: "ghost", size: "sm" })}
            href={`/api/files/${attachment.id}`}
          >
            <Download className="size-4 shrink-0" aria-hidden="true" />
            {t("download")}
          </a>
        </div>
      </div>

      {previewable ? (
        <Dialog onOpenChange={setOpen} open={open}>
          <DialogContent
            className="attachment-dialog"
            style={{ maxWidth: "min(1100px, 95vw)", width: "min(1100px, 95vw)" }}
          >
            <DialogTitle>{attachment.filename}</DialogTitle>
            <div className="attachment-preview-body">
              {isImage(attachment.mime) ? (
                // biome-ignore lint/performance/noImgElement: attachment bytes are served by the app
                <img
                  alt={attachment.filename}
                  className="attachment-preview-image"
                  src={`/api/files/${attachment.id}`}
                />
              ) : attachment.mime === "application/pdf" ? (
                <iframe
                  className="attachment-preview-frame"
                  src={`/api/files/${attachment.id}`}
                  title={attachment.filename}
                />
              ) : attachment.mime.startsWith("video/") ? (
                <video
                  className="attachment-preview-media"
                  controls
                  src={`/api/files/${attachment.id}`}
                >
                  <track kind="captions" />
                </video>
              ) : attachment.mime.startsWith("audio/") ? (
                // biome-ignore lint/a11y/useMediaCaption: uploaded audio has no caption track
                <audio
                  className="attachment-preview-audio"
                  controls
                  src={`/api/files/${attachment.id}`}
                />
              ) : loading ? (
                <p className="text-fg-subtle">{t("previewLoading")}</p>
              ) : error ? (
                <p
                  className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
                  role="alert"
                >
                  {error}
                </p>
              ) : (
                <pre className="attachment-preview-text">{text}</pre>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-[var(--space-3)] attachment-dialog-actions">
              <a className={buttonVariants({ size: "sm" })} href={`/api/files/${attachment.id}`}>
                <ExternalLink className="size-4 shrink-0" aria-hidden="true" />
                {t("openInNewTab")}
              </a>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}
