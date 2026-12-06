import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "./login-form";
import "./auth.css";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  const t = await getTranslations("auth");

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
        <h1 className="auth-title">{t("title")}</h1>
        <p className="auth-copy">{t("copy")}</p>
        <LoginForm />
        <p
          className="text-fg-subtle"
          style={{ marginTop: "var(--space-5)", fontSize: "var(--text-xs)" }}
        >
          {t("footer")}
        </p>
      </div>
    </main>
  );
}
