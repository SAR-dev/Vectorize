"use client";

import { Badge, Button, Card, CardDescription, CardTitle, EmptyState, Select } from "@app/ui";
import { Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { LoadingOverlay } from "@/components/loading-overlay";
import { trpc } from "@/lib/trpc";
import { InviteForm } from "./invite-form";

type AdminUser = Awaited<ReturnType<typeof trpc.admin.users.query>>[number];

function PlaceholderRow({
  placeholder,
  realUsers,
  onMerged,
}: {
  placeholder: AdminUser;
  realUsers: AdminUser[];
  onMerged: () => Promise<void>;
}) {
  const [target, setTarget] = useState(realUsers[0]?.id ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function merge() {
    if (!target || pending) {
      return;
    }
    const targetUser = realUsers.find((user) => user.id === target);
    if (
      !window.confirm(
        `Merge ${placeholder.name} into ${targetUser?.name ?? "the selected user"}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      await trpc.admin.mergePlaceholder.mutate({
        placeholderId: placeholder.id,
        realUserId: target,
      });
      await onMerged();
    } catch (mergeError) {
      setError(mergeError instanceof Error ? mergeError.message : "Could not merge the user");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row">
      <div>
        <strong>{placeholder.name}</strong>
        <div className="text-fg-subtle">
          {placeholder.email} · {placeholder.externalSource}
        </div>
        {error ? <div className="field-error">{error}</div> : null}
      </div>
      <div className="flex flex-wrap items-center gap-[var(--space-3)]">
        <Select
          aria-label={`Merge ${placeholder.name} into`}
          className="w-auto"
          onChange={(event) => setTarget(event.target.value)}
          value={target}
        >
          {realUsers.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} · {user.email}
            </option>
          ))}
        </Select>
        <Button
          disabled={pending || !target}
          onClick={() => void merge()}
          size="sm"
          type="button"
          variant="primary"
        >
          {pending ? "Merging…" : "Merge"}
        </Button>
      </div>
    </div>
  );
}

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setUsers(await trpc.admin.users.query());
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load users");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const placeholders = users.filter((user) => user.isPlaceholder);
  const invited = users.filter((user) => !user.isPlaceholder && user.status === "invited");
  const realUsers = users.filter((user) => !user.isPlaceholder && user.status === "active");

  async function revokeInvite(userId: string, email: string) {
    if (!window.confirm(`Revoke the invitation for ${email}?`)) {
      return;
    }
    try {
      await trpc.admin.revokeInvite.mutate({ userId });
      setNotice(`Revoked the invitation for ${email}.`);
      await load();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Could not revoke the invite");
    }
  }

  if (loading) {
    return <LoadingOverlay label="Loading users…" />;
  }

  if (error) {
    return (
      <p className="m-0 text-[length:var(--text-sm)] text-danger" role="alert">
        {error}
      </p>
    );
  }

  return (
    <>
      {notice ? (
        <Badge className="mb-[var(--space-4)]" role="status" variant="success">
          {notice}
        </Badge>
      ) : null}

      <Card className="mb-[var(--space-5)] p-[var(--space-6)]">
        <CardTitle>Invite a user</CardTitle>
        <CardDescription className="mt-[var(--space-2)]">
          Only invited email addresses can sign in. The invitation email points them to the sign-in
          page with this address.
        </CardDescription>
        <InviteForm
          onInvited={async () => {
            setNotice("Invitation sent.");
            await load();
          }}
        />

        {invited.length > 0 ? (
          <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
            <h3 className="m-0 text-[length:var(--text-md)] font-[number:var(--weight-semibold)]">
              Pending invitations
            </h3>
            {invited.map((user) => (
              <div
                className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
                key={user.id}
              >
                <span>
                  <strong>{user.name}</strong>
                  <span className="text-fg-subtle"> {user.email}</span>
                  {user.isAdmin ? <Badge className="ml-[var(--space-2)]">admin</Badge> : null}
                </span>
                <Button
                  onClick={() => void revokeInvite(user.id, user.email)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      <Card className="mb-[var(--space-5)] p-[var(--space-6)]">
        <CardTitle>Placeholder users</CardTitle>
        <CardDescription className="mt-[var(--space-2)]">
          Placeholders represent imported Atlassian authors. Merge one into an active account to
          repoint issues, pages, comments, versions, memberships, watchers, and notifications.
        </CardDescription>

        {placeholders.length === 0 ? (
          <EmptyState
            compact
            description="Imported authors will appear here after a migration run."
            icon={<Users aria-hidden="true" className="size-4 shrink-0" />}
            title="No placeholders"
          />
        ) : (
          <div className="flex flex-col gap-[var(--space-4)]">
            {placeholders.map((placeholder) => (
              <PlaceholderRow
                key={placeholder.id}
                onMerged={async () => {
                  setNotice(`Merged ${placeholder.name}.`);
                  await load();
                }}
                placeholder={placeholder}
                realUsers={realUsers}
              />
            ))}
          </div>
        )}
      </Card>

      <Card className="p-[var(--space-6)]">
        <CardTitle>Active users</CardTitle>
        <div className="flex flex-col gap-[var(--space-4)] mt-[var(--space-4)]">
          {realUsers.map((user) => (
            <div
              className="flex min-h-[var(--row-height)] items-center justify-between gap-[var(--space-5)] bg-surface px-[var(--space-5)] py-[var(--space-3)] transition-colors hover:bg-subtle [&_strong]:font-[number:var(--weight-semibold)] list-row"
              key={user.id}
            >
              <span>
                <strong>{user.name}</strong>
                <span className="text-fg-subtle"> {user.email}</span>
              </span>
              <Badge>{user.isAdmin ? "admin" : "member"}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </>
  );
}
