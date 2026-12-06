"use client";

import { Badge, Button, EmptyState, PageHeader } from "@app/ui";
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
          <Button asChild size="sm" variant="secondary">
            <Link href={`/p/${project.key}/list`}>
              <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
              {t("list")}
            </Link>
          </Button>
        }
        description={project.name}
        eyebrow={project.key}
        title={t("trash")}
      />

      {error ? (
        <p
          className="m-0 mb-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      {issues.length === 0 ? (
        <EmptyState
          icon={<Trash2 aria-hidden="true" className="size-4 shrink-0" />}
          title={t("emptyTrash")}
        />
      ) : (
        <div className="list">
          {issues.map((issue) => (
            <div
              className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
              key={issue.id}
            >
              <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                  {project.key}-{issue.number}
                </span>
                <strong>{issue.title}</strong>
                <Badge
                  variant={
                    issue.statusCategory === "done"
                      ? "done"
                      : issue.statusCategory === "in_progress"
                        ? "in-progress"
                        : "todo"
                  }
                >
                  {issue.statusName}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-[var(--space-3)]">
                <span className="text-fg-subtle">{issue.deletedAt?.slice(0, 10)}</span>
                <Button
                  disabled={pending !== null}
                  onClick={() => void restore(issue.id)}
                  size="sm"
                  type="button"
                  variant="secondary"
                >
                  {t("restore")}
                </Button>
                {confirming === issue.id ? (
                  <Button
                    disabled={pending !== null}
                    onClick={() => void permanentlyDelete(issue.id)}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    {t("confirmPermanentDelete")}
                  </Button>
                ) : (
                  <Button
                    disabled={pending !== null}
                    onClick={() => setConfirming(issue.id)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    {t("deletePermanently")}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
