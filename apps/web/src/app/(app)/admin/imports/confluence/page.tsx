import Link from "next/link";
import { notFound } from "next/navigation";
import { getSessionAuth } from "@/server/session";
import { MappingBuilder } from "./mapping-builder";

export const dynamic = "force-dynamic";

export default async function ConfluenceMappingPage() {
  const auth = await getSessionAuth();

  if (!auth?.user.isAdmin) {
    notFound();
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Confluence mapping</h1>
          <p className="sub">Build a safe CLI config for discovery, dry run, and commit.</p>
        </div>
        <Link className="btn" href="/admin/imports">
          Back to imports
        </Link>
      </div>
      <MappingBuilder />
    </>
  );
}
