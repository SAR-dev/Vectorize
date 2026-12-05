import { PageHeader } from "@app/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionAuth } from "@/server/session";
import { JiraMappingBuilder } from "./mapping-builder";

export const dynamic = "force-dynamic";

export default async function AdminJiraImportPage() {
  const auth = await getSessionAuth();
  if (!auth?.user.isAdmin) {
    notFound();
  }

  return (
    <>
      <PageHeader
        actions={
          <Link className="btn" href="/admin/imports">
            Back to imports
          </Link>
        }
        description="Build a Jira Cloud config for the CLI importer. Dry run first, then commit with the same file."
        eyebrow="Admin"
        title="Jira import"
      />
      <JiraMappingBuilder />
    </>
  );
}
