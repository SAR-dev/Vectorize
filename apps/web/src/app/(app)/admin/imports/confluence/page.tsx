import { Button, PageHeader } from "@app/ui";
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
      <PageHeader
        actions={
          <Button asChild size="sm" variant="secondary">
            <Link href="/admin/imports">Back to imports</Link>
          </Button>
        }
        description="Build a safe CLI config for discovery, dry run, and commit."
        eyebrow="Admin"
        title="Confluence mapping"
      />
      <MappingBuilder />
    </>
  );
}
