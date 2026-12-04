"use client";

import { TRPCClientError } from "@trpc/client";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trpc } from "@/lib/trpc";

function isRateLimited(error: unknown): boolean {
  return error instanceof TRPCClientError && error.data?.code === "TOO_MANY_REQUESTS";
}

export function LoginForm() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function requestLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const result = await trpc.auth.request.mutate({ email });
      setSent(true);
      setMessage(result.message);
    } catch (requestError) {
      setSent(true);
      setMessage(t("genericSent"));
      if (isRateLimited(requestError)) {
        setError(t("rateLimited"));
      }
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const result = await trpc.auth.verifyCode.mutate({ email, code });
      router.push(result.mfaRequired ? "/login/2fa" : "/");
      router.refresh();
    } catch (verifyError) {
      setError(isRateLimited(verifyError) ? t("rateLimited") : t("invalid"));
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <>
        <form onSubmit={verifyCode}>
          <p className="auth-copy">{t("codeCopy", { email })}</p>

          <label className="field" htmlFor="login-code">
            <span className="label">{t("code")}</span>
            <input
              autoComplete="one-time-code"
              className="input mono"
              id="login-code"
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
            {pending ? t("verifying") : t("verifyCode")}
          </button>

          <button
            className="btn btn--ghost"
            disabled={pending}
            onClick={() => {
              setSent(false);
              setCode("");
              setError(null);
              setMessage(null);
            }}
            style={{ marginTop: "var(--space-3)", width: "100%" }}
            type="button"
          >
            {t("useDifferentEmail")}
          </button>
        </form>

        {message ? (
          <p className="notice" role="status">
            {message}
          </p>
        ) : null}
        {error ? (
          <p className="notice notice--danger" role="alert">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <form onSubmit={requestLink}>
      <label className="field" htmlFor="login-email">
        <span className="label">{t("email")}</span>
        <input
          autoComplete="email"
          className="input"
          id="login-email"
          inputMode="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("emailPlaceholder")}
          required
          type="email"
          value={email}
        />
      </label>

      <button
        className="btn btn--primary"
        disabled={pending}
        style={{ width: "100%" }}
        type="submit"
      >
        {pending ? t("sending") : t("sendLink")}
      </button>

      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
