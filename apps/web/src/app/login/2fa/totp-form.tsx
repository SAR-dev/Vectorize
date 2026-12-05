"use client";

import { Button } from "@app/ui";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { OtpInput } from "@/components/otp-input";
import { trpc } from "@/lib/trpc";

export function TotpLoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitCode(value: string) {
    if (pending || value.length !== 6) {
      return;
    }
    setPending(true);
    setError(null);

    try {
      await trpc.auth.totp.verifyLogin.mutate({ code: value });
      router.push("/");
      router.refresh();
    } catch {
      setError(t("twoFactorInvalid"));
      setCode("");
    } finally {
      setPending(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitCode(code);
  }

  async function cancel() {
    setPending(true);
    try {
      await trpc.auth.totp.cancelLogin.mutate();
      router.push("/login");
      router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="grid gap-[var(--space-2)] mb-[var(--space-5)]">
        <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
          {t("code")}
        </span>
        <OtpInput
          disabled={pending}
          idPrefix="totp"
          label={t("code")}
          onChange={setCode}
          onComplete={(value) => void submitCode(value)}
          value={code}
        />
      </div>

      <Button
        className="w-full"
        disabled={pending || code.length !== 6}
        type="submit"
        variant="primary"
      >
        {pending ? t("verifying") : t("twoFactorVerify")}
      </Button>

      <Button
        className="mt-[var(--space-3)] w-full"
        disabled={pending}
        onClick={() => void cancel()}
        type="button"
        variant="ghost"
      >
        {t("twoFactorCancel")}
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
