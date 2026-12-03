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
      <div className="page-head">
        <div>
          <h1 className="h1">Imports</h1>
          <p className="sub">
            Confluence dry runs and migration runs. Discovery, commit, comments, versions, and
            attachments are available from the CLI.
          </p>
        </div>
        <Link className="btn btn--primary" href="/admin/imports/confluence">
          Build mapping config
        </Link>
      </div>

      <ImportRuns />
    </>
  );
}
