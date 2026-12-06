"use client";

import { buttonVariants } from "@app/ui";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { NewIssueDialog } from "@/components/new-issue-dialog";
import type { ProjectMember, ProjectStatus } from "@/lib/issue-types";

export function SummaryCreate({
  projectId,
  statuses,
  members,
}: {
  projectId: string;
  statuses: ProjectStatus[];
  members: ProjectMember[];
}) {
  const t = useTranslations("issues");
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className={buttonVariants({ variant: "primary" })}
        onClick={() => setOpen(true)}
        type="button"
      >
        <Plus aria-hidden="true" className="size-4 shrink-0" />
        {t("createIssue")}
      </button>
      <NewIssueDialog
        members={members}
        onClose={() => setOpen(false)}
        onCreated={() => {
          router.refresh();
        }}
        open={open}
        projectId={projectId}
        statuses={statuses}
      />
    </>
  );
}
