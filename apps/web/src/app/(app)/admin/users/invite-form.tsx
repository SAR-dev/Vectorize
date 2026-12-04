"use client";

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
      <div className="row" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
        <label className="field" htmlFor="invite-email" style={{ minWidth: 240 }}>
          <span className="label">Email</span>
          <input
            autoComplete="email"
            className="input"
            id="invite-email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="person@example.com"
            required
            type="email"
            value={email}
          />
        </label>
        <label className="field" htmlFor="invite-name" style={{ minWidth: 180 }}>
          <span className="label">Name (optional)</span>
          <input
            className="input"
            id="invite-name"
            onChange={(event) => setName(event.target.value)}
            type="text"
            value={name}
          />
        </label>
        <label className="row" htmlFor="invite-admin" style={{ paddingBottom: "var(--space-2)" }}>
          <input
            checked={isAdmin}
            id="invite-admin"
            onChange={(event) => setIsAdmin(event.target.checked)}
            type="checkbox"
          />
          <span>Instance admin</span>
        </label>
        <button className="btn btn--primary" disabled={pending} type="submit">
          {pending ? "Sending…" : "Send invite"}
        </button>
      </div>
      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
