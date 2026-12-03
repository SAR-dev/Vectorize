import { can, getSpaceByKey, listSpaceMembers, resolveSpaceContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";
import { SpaceSettings } from "./space-settings";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ key: string }>;
};

export default async function SpaceSettingsPage({ params }: PageProps) {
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

  if (!context) {
    notFound();
  }

  if (!can(context.access, "manage_access") && !can(context.access, "restore")) {
    redirect(`/s/${space.key}`);
  }

  const members = await listSpaceMembers(db, space.id);

  return (
    <SpaceSettings
      members={members}
      space={{
        id: space.id,
        key: space.key,
        name: space.name,
        description: space.description,
        defaultRole: space.defaultRole,
        archived: space.archivedAt !== null,
      }}
    />
  );
}
