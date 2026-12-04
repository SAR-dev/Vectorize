"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

type DeletedIssue = {
  id: string;
  number: number;
  title: string;
  type: string;
  statusName: string;
  statusCategory: string;
  deletedAt: string | null;
};

export function TrashPage({
  project,
  initialIssues,
}: {
  project: { id: string; key: string; name: string };
  initialIssues: DeletedIssue[];
}) {
  const t = useTranslations("issues");
  const [issues, setIssues] = useState(initialIssues);
  const [pending, setPending] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function restore(issueId: string) {
    setPending(issueId);
    setError(null);

    try {
      await trpc.issues.restore.mutate({ issueId });
      setIssues((current) => current.filter((issue) => issue.id !== issueId));
    } catch (restoreError) {
      setError(
        restoreError instanceof Error ? restoreError.message : "Could not restore the issue",
      );
    } finally {
      setPending(null);
    }
  }

  async function permanentlyDelete(issueId: string) {
    setPending(issueId);
    setError(null);

    try {
      await trpc.issues.permanentDelete.mutate({ issueId });
      setIssues((current) => current.filter((issue) => issue.id !== issueId));
      setConfirming(null);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete the issue");
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="row" style={{ gap: "var(--space-3)" }}>
            <span className="badge badge--accent project-key">{project.key}</span>
            <h1 className="h1">{t("trash")}</h1>
          </div>
          <p className="sub">{project.name}</p>
        </div>
        <Link className="btn" href={`/p/${project.key}/list`}>
          <ArrowLeft className="nav-icon" aria-hidden="true" />
          {t("list")}
        </Link>
      </div>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      {issues.length === 0 ? (
        <div className="empty">
          <strong>{t("emptyTrash")}</strong>
        </div>
      ) : (
        <div className="list">
          {issues.map((issue) => (
            <div className="list-row" key={issue.id}>
              <div className="row">
                <span className="mono subtle">
                  {project.key}-{issue.number}
                </span>
                <strong>{issue.title}</strong>
                <span className={`badge badge--${issue.statusCategory}`}>{issue.statusName}</span>
              </div>
              <div className="row">
                <span className="subtle">{issue.deletedAt?.slice(0, 10)}</span>
                <button
                  className="btn btn--sm"
                  disabled={pending !== null}
                  onClick={() => void restore(issue.id)}
                  type="button"
                >
                  {t("restore")}
                </button>
                {confirming === issue.id ? (
                  <button
                    className="btn btn--sm"
                    disabled={pending !== null}
                    onClick={() => void permanentlyDelete(issue.id)}
                    type="button"
                  >
                    {t("confirmPermanentDelete")}
                  </button>
                ) : (
                  <button
                    className="btn btn--ghost btn--sm"
                    disabled={pending !== null}
                    onClick={() => setConfirming(issue.id)}
                    type="button"
                  >
                    {t("deletePermanently")}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
