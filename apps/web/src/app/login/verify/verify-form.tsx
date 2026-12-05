"use client";

import { Button } from "@app/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

export function VerifyForm({ token, email }: { token: string; email: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const result = await trpc.auth.verifyToken.mutate({ token });
      router.push(result.mfaRequired ? "/login/2fa" : "/");
      router.refresh();
    } catch {
      setError(t("invalid"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <Button className="w-full" disabled={pending} type="submit" variant="primary">
        {pending ? t("confirming") : t("confirmAs", { email })}
      </Button>

      {error ? (
        <p
          className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </form>
  );
}
