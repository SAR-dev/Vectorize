import { PageHeader } from "@app/ui";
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
          <Link className="btn btn--primary" href="/admin/imports/confluence">
            Build mapping config
          </Link>
        }
        description="Confluence dry runs and migration runs. Discovery, commit, comments, versions, and attachments are available from the CLI."
        title="Imports"
      />

      <ImportRuns />
    </>
  );
}
