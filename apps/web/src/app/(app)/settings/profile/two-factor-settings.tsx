"use client";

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
    <section className="card card--wide">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h2 className="card-title">{t("twoFactorTitle")}</h2>
          <p className="card-copy">{t("twoFactorCopy")}</p>
        </div>
        <span className={enabled ? "badge badge--success" : "badge"}>
          {enabled ? t("twoFactorEnabled") : t("twoFactorDisabled")}
        </span>
      </div>

      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}

      {enabled ? (
        <form onSubmit={disable}>
          <p className="card-copy">{t("twoFactorDisableCopy")}</p>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <div className="field">
              <span className="label">{t("twoFactorCode")}</span>
              <OtpInput
                disabled={pending}
                idPrefix="totp-disable"
                label={t("twoFactorCode")}
                onChange={setCode}
                onComplete={(value) => void disableCode(value)}
                value={code}
              />
            </div>
            <button
              className="btn btn--danger"
              disabled={pending || code.length !== 6}
              type="submit"
            >
              {t("twoFactorDisable")}
            </button>
          </div>
          {error ? (
            <p className="notice notice--danger" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : setup ? (
        <form onSubmit={enable}>
          <p className="card-copy">{t("twoFactorSetupCopy")}</p>
          <div className="stack">
            <div>
              <span className="label">{t("twoFactorSecret")}</span>
              <code className="mono" style={{ wordBreak: "break-all" }}>
                {setup.secret}
              </code>
            </div>
            <div>
              <span className="label">{t("twoFactorUri")}</span>
              <a className="subtle" href={setup.uri} style={{ wordBreak: "break-all" }}>
                {setup.uri}
              </a>
            </div>
          </div>
          <div className="field" style={{ marginTop: "var(--space-4)" }}>
            <span className="label">{t("twoFactorCode")}</span>
            <OtpInput
              disabled={pending}
              idPrefix="totp-enable"
              label={t("twoFactorCode")}
              onChange={setCode}
              onComplete={(value) => void enableCode(value)}
              value={code}
            />
          </div>
          <div className="row">
            <button
              className="btn btn--primary"
              disabled={pending || code.length !== 6}
              type="submit"
            >
              {t("twoFactorEnable")}
            </button>
            <button
              className="btn btn--ghost"
              disabled={pending}
              onClick={() => {
                setSetup(null);
                reset();
              }}
              type="button"
            >
              {t("twoFactorCancel")}
            </button>
          </div>
          {error ? (
            <p className="notice notice--danger" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      ) : (
        <button
          className="btn btn--primary"
          disabled={pending}
          onClick={() => void startSetup()}
          type="button"
        >
          {pending ? t("twoFactorStarting") : t("twoFactorSetup")}
        </button>
      )}

      {!setup && !enabled && error ? (
        <p className="notice notice--danger" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
