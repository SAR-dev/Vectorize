"use client";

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
      <button
        className="btn btn--primary"
        disabled={pending}
        style={{ width: "100%" }}
        type="submit"
      >
        {pending ? t("confirming") : t("confirmAs", { email })}
      </button>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
