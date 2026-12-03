import { redirect } from "next/navigation";
import { getSessionAuth } from "@/server/session";
import { SearchPageClient } from "./search-page-client";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: PageProps) {
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/landing");
  }

  const { q } = await searchParams;
  return <SearchPageClient initialQuery={q ?? ""} />;
}
