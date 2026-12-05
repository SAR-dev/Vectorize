"use client";

import { Button, Field, FieldLabel, Input } from "@app/ui";
import { TRPCClientError } from "@trpc/client";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { OtpInput } from "@/components/otp-input";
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

  async function submitCode(value: string) {
    if (pending || value.length !== 6) {
      return;
    }
    setPending(true);
    setError(null);

    try {
      const result = await trpc.auth.verifyCode.mutate({ email, code: value });
      router.push(result.mfaRequired ? "/login/2fa" : "/");
      router.refresh();
    } catch (verifyError) {
      setError(isRateLimited(verifyError) ? t("rateLimited") : t("invalid"));
    } finally {
      setPending(false);
    }
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitCode(code);
  }

  if (sent) {
    return (
      <>
        <form onSubmit={verifyCode}>
          <p className="auth-copy">{t("codeCopy", { email })}</p>

          <div className="grid gap-[var(--space-2)] mb-[var(--space-5)]">
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("code")}
            </span>
            <OtpInput
              disabled={pending}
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
            {pending ? t("verifying") : t("verifyCode")}
          </Button>

          <Button
            className="mt-[var(--space-3)] w-full"
            disabled={pending}
            onClick={() => {
              setSent(false);
              setCode("");
              setError(null);
              setMessage(null);
            }}
            type="button"
            variant="ghost"
          >
            {t("useDifferentEmail")}
          </Button>
        </form>

        {message ? (
          <p
            className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-accent-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-accent"
            role="status"
          >
            {message}
          </p>
        ) : null}
        {error ? (
          <p
            className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
            role="alert"
          >
            {error}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <form onSubmit={requestLink}>
      <Field className="mb-[var(--space-5)]">
        <FieldLabel htmlFor="login-email">{t("email")}</FieldLabel>
        <Input
          autoComplete="email"
          id="login-email"
          inputMode="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t("emailPlaceholder")}
          required
          type="email"
          value={email}
        />
      </Field>

      <Button className="w-full" disabled={pending} type="submit" variant="primary">
        {pending ? t("sending") : t("sendLink")}
      </Button>

      {message ? (
        <p
          className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-accent-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-accent"
          role="status"
        >
          {message}
        </p>
      ) : null}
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
