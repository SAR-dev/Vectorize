"use client";

import { Button, Checkbox, Field, FieldLabel, Input } from "@app/ui";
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
      <div className="flex flex-wrap gap-[var(--space-3)] items-end">
        <Field className="min-w-[14rem] flex-1">
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input
            autoComplete="email"
            id="invite-email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="person@example.com"
            required
            type="email"
            value={email}
          />
        </Field>
        <Field className="min-w-[14rem] flex-1">
          <FieldLabel htmlFor="invite-name">Name (optional)</FieldLabel>
          <Input
            id="invite-name"
            onChange={(event) => setName(event.target.value)}
            type="text"
            value={name}
          />
        </Field>
        <label
          className="flex flex-wrap items-center gap-[var(--space-3)] min-h-[var(--control-md)]"
          htmlFor="invite-admin"
        >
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
