import { can, getSpaceByKey, listDeletedPages, listPages, resolveSpaceContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { SpaceHome } from "./space-home";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

export default async function SpacePage({ params }: PageProps) {
  const { key } = await params;
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/landing");
  }

  const db = getDb();
  const space = await getSpaceByKey(db, key);

  if (!space) {
    notFound();
  }

  const context = await resolveSpaceContext(db, {
    spaceId: space.id,
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });

  if (!context || !can(context.access, "view")) {
    notFound();
  }

  const pages = await listPages(db, {
    spaceId: space.id,
    actorId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });
  const canManage = can(context.access, "restore") || can(context.access, "manage_access");
  const deletedPages = canManage
    ? await listDeletedPages(db, {
        spaceId: space.id,
        actorId: auth.user.id,
        instanceAdmin: auth.user.isAdmin,
      })
    : [];

  return (
    <SpaceHome
      canCreate={can(context.access, "create_content")}
      canEdit={can(context.access, "move_content")}
      canManage={canManage}
      deletedPages={deletedPages.map((page) => ({
        ...page,
        deletedAt: page.deletedAt?.toISOString() ?? null,
        updatedAt: page.updatedAt.toISOString(),
      }))}
      pages={pages.map((page) => ({
        ...page,
        updatedAt: page.updatedAt.toISOString(),
      }))}
      space={{ id: space.id, key: space.key, name: space.name, description: space.description }}
    />
  );
}
