"use client";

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
      <div className="field">
        <span className="label">{t("code")}</span>
        <OtpInput
          disabled={pending}
          idPrefix="totp"
          label={t("code")}
          onChange={setCode}
          onComplete={(value) => void submitCode(value)}
          value={code}
        />
      </div>

      <button
        className="btn btn--primary"
        disabled={pending || code.length !== 6}
        style={{ width: "100%" }}
        type="submit"
      >
        {pending ? t("verifying") : t("twoFactorVerify")}
      </button>

      <button
        className="btn btn--ghost"
        disabled={pending}
        onClick={() => void cancel()}
        style={{ marginTop: "var(--space-3)", width: "100%" }}
        type="button"
      >
        {t("twoFactorCancel")}
      </button>

      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
