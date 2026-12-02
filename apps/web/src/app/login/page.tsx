import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

export default function LoginPage() {
  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="auth-brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            V
          </span>
          <span>Vectorize</span>
        </Link>
        <h1 className="auth-title">Sign in</h1>
        <p className="auth-copy">
          Enter your work email. We will send a magic link and a six-digit code. No password needed.
        </p>
        <LoginForm />
        <p className="subtle" style={{ marginTop: "var(--space-5)", fontSize: "var(--text-xs)" }}>
          Japanese and English are both supported. Need help? Ask your workspace admin.
        </p>
      </div>
    </main>
  );
}
