"use client";

import { EmptyState, PageHeader } from "@app/ui";
import { ArrowLeft, Trash2 } from "lucide-react";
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
      <PageHeader
        actions={
          <Link className="btn" href={`/p/${project.key}/list`}>
            <ArrowLeft aria-hidden="true" className="nav-icon" />
            {t("list")}
          </Link>
        }
        description={project.name}
        eyebrow={project.key}
        title={t("trash")}
      />

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}

      {issues.length === 0 ? (
        <EmptyState
          icon={<Trash2 aria-hidden="true" className="nav-icon" />}
          title={t("emptyTrash")}
        />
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
