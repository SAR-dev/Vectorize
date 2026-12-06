import { peekLoginToken } from "@app/core";
import { buttonVariants } from "@app/ui";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getDb } from "@/server/db";
import { VerifyForm } from "./verify-form";
import "../auth.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirm sign-in",
};

type VerifyPageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const t = await getTranslations("auth");
  const { token } = await searchParams;
  const email = token ? ((await peekLoginToken(getDb(), token))?.email ?? null) : null;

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

        <h1 className="auth-title">{t("confirmTitle")}</h1>

        {token && email ? (
          <>
            <p className="auth-copy">{t("confirmCopy")}</p>
            <VerifyForm token={token} email={email} />
          </>
        ) : (
          <>
            <p className="auth-copy">{t("incomplete")}</p>
            <Link
              className={buttonVariants({ variant: "primary" })}
              href="/login"
              style={{ width: "100%" }}
            >
              {t("backToSignIn")}
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
