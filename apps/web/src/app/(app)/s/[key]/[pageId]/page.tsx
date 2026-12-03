import { can, getPage, getSpaceByKey, listPages, pageAuthorName } from "@app/core";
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
    redirect("/landing");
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

  let pages: { id: string; parentId: string | null; title: string }[] = [];

  try {
    const rows = await listPages(db, {
      spaceId: space.id,
      actorId: auth.user.id,
      instanceAdmin: auth.user.isAdmin,
    });
    pages = rows.map((row) => ({ id: row.id, parentId: row.parentId, title: row.title }));
  } catch {
    // Page-only grants allow viewing the page without the space tree.
  }

  const byId = new Map(pages.map((row) => [row.id, row]));
  const ancestors: { id: string; title: string }[] = [];
  const visited = new Set<string>([pageId]);
  let cursor = result.page.parentId;

  while (cursor && !visited.has(cursor)) {
    const ancestor = byId.get(cursor);
    if (!ancestor) {
      break;
    }
    visited.add(cursor);
    ancestors.unshift({ id: ancestor.id, title: ancestor.title });
    cursor = ancestor.parentId;
  }

  const editedBy = result.page.updatedBy ? await pageAuthorName(db, result.page.updatedBy) : null;

  return (
    <PageEditor
      ancestors={ancestors}
      canComment={can(result.access.access, "comment")}
      canCreate={can(result.access.access, "create_content")}
      canDelete={can(result.access.access, "delete_content")}
      canEdit={can(result.access.access, "edit_content")}
      editedBy={editedBy}
      page={{
        ...result.page,
        createdAt: result.page.createdAt.toISOString(),
        updatedAt: result.page.updatedAt.toISOString(),
        deletedAt: result.page.deletedAt?.toISOString() ?? null,
      }}
      pages={pages}
      space={{ id: space.id, key: space.key, name: space.name }}
      user={{ id: auth.user.id, name: auth.user.name }}
    />
  );
}
