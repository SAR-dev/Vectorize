import { PageHeader } from "@app/ui";
import { notFound } from "next/navigation";
import { getSessionAuth } from "@/server/session";
import { AdminUsers } from "./admin-users";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const auth = await getSessionAuth();

  if (!auth?.user.isAdmin) {
    notFound();
  }

  return (
    <>
      <PageHeader
        description="Invite members, manage pending invitations, and merge imported placeholders."
        eyebrow="Admin"
        title="Users"
      />
      <AdminUsers />
    </>
  );
}
