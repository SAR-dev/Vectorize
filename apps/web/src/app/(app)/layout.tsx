import { listProjects } from "@app/core";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getDb } from "@/server/db";
import { getSessionAuth } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const auth = await getSessionAuth();

  if (!auth) {
    redirect("/landing");
  }

  const projects = auth
    ? await listProjects(getDb(), {
        userId: auth.user.id,
        isInstanceAdmin: auth.user.isAdmin,
      })
    : [];

  return (
    <AppShell
      projects={projects.map((project) => ({
        id: project.id,
        key: project.key,
        name: project.name,
      }))}
      user={
        auth
          ? {
              id: auth.user.id,
              name: auth.user.name,
              email: auth.user.email,
              isAdmin: auth.user.isAdmin,
            }
          : null
      }
    >
      {children}
    </AppShell>
  );
}
