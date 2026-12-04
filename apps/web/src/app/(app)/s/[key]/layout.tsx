import { can, getSpaceByKey, listSpaces, resolveSpaceContext } from "@app/core";
import { notFound, redirect } from "next/navigation";
import { SpaceShell } from "@/components/space-shell";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ key: string }>;
};

export default async function SpaceLayout({ children, params }: LayoutProps) {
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

  const spaces = await listSpaces(db, {
    userId: auth.user.id,
    instanceAdmin: auth.user.isAdmin,
  });

  return (
    <SpaceShell
      canManage={can(context.access, "manage_access") || can(context.access, "restore")}
      space={{
        id: space.id,
        key: space.key,
        name: space.name,
        description: space.description,
      }}
      spaces={spaces.map((item) => ({
        id: item.id,
        key: item.key,
        name: item.name,
        description: item.description,
      }))}
    >
      {children}
    </SpaceShell>
  );
}
