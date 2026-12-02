import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  const t = await getTranslations("auth");

  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="auth-brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            V
          </span>
          <span>Vectorize</span>
        </Link>
        <h1 className="auth-title">{t("title")}</h1>
        <p className="auth-copy">{t("copy")}</p>
        <LoginForm />
        <p className="subtle" style={{ marginTop: "var(--space-5)", fontSize: "var(--text-xs)" }}>
          {t("footer")}
        </p>
      </div>
    </main>
  );
}
