"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

export function TotpLoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      await trpc.auth.totp.verifyLogin.mutate({ code });
      router.push("/");
      router.refresh();
    } catch {
      setError(t("twoFactorInvalid"));
      setCode("");
    } finally {
      setPending(false);
    }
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
    <>
      <form onSubmit={onSubmit}>
        <label className="field" htmlFor="totp-code">
          <span className="label">{t("code")}</span>
          <input
            autoComplete="one-time-code"
            className="input mono"
            id="totp-code"
            inputMode="numeric"
            maxLength={6}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            pattern="[0-9]{6}"
            placeholder={t("codePlaceholder")}
            required
            type="text"
            value={code}
          />
        </label>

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
    </>
  );
}
