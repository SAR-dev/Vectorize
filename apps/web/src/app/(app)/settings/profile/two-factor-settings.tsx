"use client";

import { Badge, Button, Card, CardDescription, CardTitle } from "@app/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { OtpInput } from "@/components/otp-input";
import { trpc } from "@/lib/trpc";

export function TwoFactorSettings({ initialEnabled }: { initialEnabled: boolean }) {
  const t = useTranslations("profile");
  const [enabled, setEnabled] = useState(initialEnabled);
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function reset() {
    setCode("");
    setError(null);
  }

  async function startSetup() {
    setPending(true);
    reset();
    try {
      setSetup(await trpc.auth.totp.setup.mutate());
      setNotice(null);
    } catch (setupError) {
      setError(setupError instanceof Error ? setupError.message : t("twoFactorInvalid"));
    } finally {
      setPending(false);
    }
  }

  async function enableCode(value: string) {
    if (pending || value.length !== 6) {
      return;
    }
    setPending(true);
    reset();
    try {
      await trpc.auth.totp.enable.mutate({ code: value });
      setEnabled(true);
      setSetup(null);
      setNotice(t("twoFactorSaved"));
    } catch (enableError) {
      setError(enableError instanceof Error ? enableError.message : t("twoFactorInvalid"));
    } finally {
      setPending(false);
    }
  }

  async function disableCode(value: string) {
    if (pending || value.length !== 6) {
      return;
    }
    if (!window.confirm(t("twoFactorDisableConfirm"))) {
      return;
    }
    setPending(true);
    reset();
    try {
      await trpc.auth.totp.disable.mutate({ code: value });
      setEnabled(false);
      setNotice(t("twoFactorRemoved"));
    } catch (disableError) {
      setError(disableError instanceof Error ? disableError.message : t("twoFactorInvalid"));
    } finally {
      setPending(false);
    }
  }

  async function enable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await enableCode(code);
  }

  async function disable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await disableCode(code);
  }

  return (
    <Card className="col-span-full p-[var(--space-6)]">
      <div className="flex flex-wrap items-center gap-[var(--space-3)] justify-between">
        <div>
          <CardTitle>{t("twoFactorTitle")}</CardTitle>
          <CardDescription className="mb-[var(--space-4)]">{t("twoFactorCopy")}</CardDescription>
        </div>
        <Badge variant={enabled ? "success" : "neutral"}>
          {enabled ? t("twoFactorEnabled") : t("twoFactorDisabled")}
        </Badge>
      </div>

      {notice ? (
        <p
          className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-accent-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-accent"
          role="status"
        >
          {notice}
        </p>
      ) : null}

      {enabled ? (
        <form onSubmit={disable}>
          <CardDescription className="mb-[var(--space-4)]">
            {t("twoFactorDisableCopy")}
          </CardDescription>
          <div
            className="flex flex-wrap items-center gap-[var(--space-3)]"
            style={{ alignItems: "flex-end" }}
          >
            <div className="grid gap-[var(--space-2)] mb-[var(--space-5)]">
              <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                {t("twoFactorCode")}
              </span>
              <OtpInput
                disabled={pending}
                idPrefix="totp-disable"
                label={t("twoFactorCode")}
                onChange={setCode}
                onComplete={(value) => void disableCode(value)}
                value={code}
              />
            </div>
            <Button disabled={pending || code.length !== 6} type="submit" variant="danger">
              {t("twoFactorDisable")}
            </Button>
          </div>
          {error ? (
            <p
              className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </form>
      ) : setup ? (
        <form onSubmit={enable}>
          <CardDescription className="mb-[var(--space-4)]">
            {t("twoFactorSetupCopy")}
          </CardDescription>
          <div className="flex flex-col gap-[var(--space-4)]">
            <div>
              <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                {t("twoFactorSecret")}
              </span>
              <code className="break-all font-[family-name:var(--font-mono)]" id="totp-secret">
                {setup.secret}
              </code>
            </div>
            <div>
              <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
                {t("twoFactorUri")}
              </span>
              <a className="break-all text-fg-subtle" href={setup.uri}>
                {setup.uri}
              </a>
            </div>
          </div>
          <div className="grid gap-[var(--space-2)] mb-[var(--space-5)] mt-[var(--space-4)]">
            <span className="text-[length:var(--text-xs)] font-[number:var(--weight-medium)] text-fg-muted">
              {t("twoFactorCode")}
            </span>
            <OtpInput
              disabled={pending}
              idPrefix="totp-enable"
              label={t("twoFactorCode")}
              onChange={setCode}
              onComplete={(value) => void enableCode(value)}
              value={code}
            />
          </div>
          <div className="flex flex-wrap items-center gap-[var(--space-3)]">
            <Button disabled={pending || code.length !== 6} type="submit" variant="primary">
              {t("twoFactorEnable")}
            </Button>
            <Button
              disabled={pending}
              onClick={() => {
                setSetup(null);
                reset();
              }}
              type="button"
              variant="ghost"
            >
              {t("twoFactorCancel")}
            </Button>
          </div>
          {error ? (
            <p
              className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
              role="alert"
            >
              {error}
            </p>
          ) : null}
        </form>
      ) : (
        <Button
          disabled={pending}
          onClick={() => void startSetup()}
          type="button"
          variant="primary"
        >
          {pending ? t("twoFactorStarting") : t("twoFactorSetup")}
        </Button>
      )}

      {!setup && !enabled && error ? (
        <p
          className="mt-[var(--space-4)] rounded-[var(--radius-md)] bg-danger-subtle p-[var(--space-4)] text-[length:var(--text-sm)] text-danger"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </Card>
  );
}
