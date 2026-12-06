import { resolveSession, SESSION_COOKIE_NAME } from "@app/core";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { getAuthSettings, getEnv } from "@/server/env";
import { TotpLoginForm } from "./totp-form";
import "../auth.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Two-factor authentication",
};

export default async function TotpLoginPage() {
  const t = await getTranslations("auth");
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const auth = token
    ? await resolveSession(getDb(), token, getAuthSettings(getEnv()), new Date(), {
        allowPending: true,
      })
    : null;

  if (!auth) {
    redirect("/login");
  }
  if (!auth.session.mfaPending) {
    redirect("/");
  }

  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="auth-brand" href="/">
          <Image
            alt=""
            className="block size-[var(--space-8)] shrink-0 rounded-lg object-contain shadow-[var(--shadow-sm)]"
            height={24}
            src="/vectorize-icon.svg"
            unoptimized
            width={24}
          />
          <span>Vectorize</span>
        </Link>

        <h1 className="auth-title">{t("twoFactorTitle")}</h1>
        <p className="auth-copy">{t("twoFactorCopy")}</p>
        <TotpLoginForm />
      </div>
    </main>
  );
}
