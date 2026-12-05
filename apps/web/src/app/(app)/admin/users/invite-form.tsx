"use client";

import { Button, Checkbox, Input } from "@app/ui";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

export function InviteForm({ onInvited }: { onInvited: () => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function invite(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await trpc.admin.invite.mutate({
        email,
        ...(name.trim() ? { name: name.trim() } : {}),
        isAdmin,
      });
      setEmail("");
      setName("");
      setIsAdmin(false);
      await onInvited();
    } catch (inviteError) {
      setError(
        inviteError instanceof Error ? inviteError.message : "Could not send the invitation",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={invite}>
      <div className="row row--form">
        <label className="field field--grow" htmlFor="invite-email">
          <span className="label">Email</span>
          <Input
            autoComplete="email"
            id="invite-email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="person@example.com"
            required
            type="email"
            value={email}
          />
        </label>
        <label className="field field--grow" htmlFor="invite-name">
          <span className="label">Name (optional)</span>
          <Input
            id="invite-name"
            onChange={(event) => setName(event.target.value)}
            type="text"
            value={name}
          />
        </label>
        <label className="row row--check" htmlFor="invite-admin">
          <Checkbox
            checked={isAdmin}
            id="invite-admin"
            onChange={(event) => setIsAdmin(event.target.checked)}
          />
          <span>Instance admin</span>
        </label>
        <Button disabled={pending} type="submit" variant="primary">
          {pending ? "Sending…" : "Send invite"}
        </Button>
      </div>
      {error ? (
        <p
          className="m-0 mt-[var(--space-3)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
