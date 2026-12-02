import { can, getPage, getSpaceByKey } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { PageEditor } from "./page-editor";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string; pageId: string }>;
};

export default async function SpacePageView({ params }: PageProps) {
  const { key, pageId } = await params;
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/login");
  }

  const db = getDb();
  const space = await getSpaceByKey(db, key);

  if (!space) {
    notFound();
  }

  const result = await getPage(db, {
    pageId,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });

  if (result.page.spaceId !== space.id) {
    notFound();
  }

  return (
    <PageEditor
      canComment={can(result.access.access, "comment")}
      canDelete={can(result.access.access, "delete_content")}
      canEdit={can(result.access.access, "edit_content")}
      page={{
        ...result.page,
        createdAt: result.page.createdAt.toISOString(),
        updatedAt: result.page.updatedAt.toISOString(),
        deletedAt: result.page.deletedAt?.toISOString() ?? null,
      }}
      space={{ key: space.key, name: space.name }}
    />
  );
}
