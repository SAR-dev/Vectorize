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
      <div className="page-head">
        <div>
          <h1 className="h1">Users</h1>
          <p className="sub">
            Invite members, manage pending invitations, and merge imported placeholders.
          </p>
        </div>
      </div>
      <AdminUsers />
    </>
  );
}
