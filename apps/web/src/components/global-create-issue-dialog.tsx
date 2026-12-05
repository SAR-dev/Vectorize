"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@app/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import type { PaletteProject } from "@/components/command-palette";
import { LoadingOverlay } from "@/components/loading-overlay";
import { NewIssueDialog } from "@/components/new-issue-dialog";
import type { ProjectMember, ProjectSprint, ProjectStatus } from "@/lib/issue-types";
import { trpc } from "@/lib/trpc";

export function GlobalCreateIssueDialog({
  open,
  onOpenChange,
  projects,
  activeProjectId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: PaletteProject[];
  activeProjectId: string | null;
}) {
  const t = useTranslations("issues");
  const common = useTranslations("common");
  const router = useRouter();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(activeProjectId);
  const [statuses, setStatuses] = useState<ProjectStatus[] | null>(null);
  const [members, setMembers] = useState<ProjectMember[] | null>(null);
  const [sprints, setSprints] = useState<ProjectSprint[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setSelectedProjectId(null);
      setStatuses(null);
      setMembers(null);
      setSprints(null);
      setError(null);
      return;
    }

    setSelectedProjectId(activeProjectId);
  }, [open, activeProjectId]);

  useEffect(() => {
    if (!open || !selectedProjectId) {
      return;
    }

    let cancelled = false;
    setStatuses(null);
    setMembers(null);
    setSprints(null);
    setError(null);

    void Promise.all([
      trpc.projects.statuses.query({ projectId: selectedProjectId }),
      trpc.projects.members.query({ projectId: selectedProjectId }),
      trpc.projects.sprints.query({ projectId: selectedProjectId }),
    ])
      .then(([statusResponse, memberRows, sprintRows]) => {
        if (cancelled) {
          return;
        }
        setStatuses(statusResponse.statuses);
        setMembers(memberRows);
        setSprints(sprintRows);
      })
      .catch((loadError: unknown) => {
        if (cancelled) {
          return;
        }
        setError(loadError instanceof Error ? loadError.message : t("createLoadError"));
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectedProjectId, t]);

  if (!open) {
    return null;
  }

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null;
  const ready = statuses && members && sprints;

  if (!selectedProjectId) {
    return (
      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent closeLabel={common("cancel")}>
          <DialogHeader>
            <DialogTitle>{t("chooseProject")}</DialogTitle>
            <DialogDescription>{t("chooseProjectCopy")}</DialogDescription>
          </DialogHeader>
          <div className="mt-[var(--space-5)] grid gap-[var(--space-2)]">
            {projects.map((project) => (
              <Button
                className="h-auto justify-start py-[var(--space-3)]"
                key={project.id}
                onClick={() => setSelectedProjectId(project.id)}
                type="button"
                variant="secondary"
              >
                <span className="font-[family-name:var(--font-mono)] text-fg-subtle">
                  {project.key}
                </span>
                <span className="truncate">{project.name}</span>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (error) {
    return (
      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent closeLabel={common("cancel")}>
          <DialogHeader>
            <DialogTitle>{t("createTitle")}</DialogTitle>
            <DialogDescription>{t("createCopy")}</DialogDescription>
          </DialogHeader>
          <p
            className="mt-[var(--space-5)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
            role="alert"
          >
            {error}
          </p>
          <div className="mt-[var(--space-5)] flex justify-end gap-[var(--space-3)]">
            <Button onClick={() => setSelectedProjectId(null)} type="button" variant="secondary">
              {t("chooseProject")}
            </Button>
            <Button onClick={() => onOpenChange(false)} type="button">
              {common("cancel")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!ready || !selectedProject) {
    return (
      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent closeLabel={common("cancel")} showClose={false}>
          <DialogHeader className="sr-only">
            <DialogTitle>{common("loading")}</DialogTitle>
          </DialogHeader>
          <LoadingOverlay label={common("loading")} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <NewIssueDialog
      members={members}
      onClose={() => onOpenChange(false)}
      onCreated={(issueId, openAfter, keepOpen) => {
        if (keepOpen && !openAfter) {
          return;
        }

        onOpenChange(false);
        router.push(`/p/${selectedProject.key}/list?issue=${issueId}`);
      }}
      open={open}
      projectId={selectedProject.id}
      sprints={sprints}
      statuses={statuses}
    />
  );
}
