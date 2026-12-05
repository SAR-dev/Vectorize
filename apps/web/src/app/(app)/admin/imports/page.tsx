import { Button, PageHeader } from "@app/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionAuth } from "@/server/session";
import { ImportRuns } from "./import-runs";

export const dynamic = "force-dynamic";

export default async function AdminImportsPage() {
  const auth = await getSessionAuth();

  if (!auth?.user.isAdmin) {
    notFound();
  }

  return (
    <>
      <PageHeader
        actions={
          <div className="flex flex-wrap items-center gap-[var(--space-3)]">
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin/imports/jira">Jira config builder</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin/imports/confluence">Confluence mapping config</Link>
            </Button>
          </div>
        }
        description="Jira and Confluence dry runs and migration runs. Discovery, commit, comments, versions, attachments, worklogs, and custom fields run from the CLI."
        eyebrow="Admin"
        title="Imports"
      />

      <ImportRuns />
    </>
  );
}
