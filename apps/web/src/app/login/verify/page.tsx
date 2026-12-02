import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Confirm sign-in",
};

type VerifyPageProps = {
  searchParams: Promise<{ token?: string; code?: string }>;
};

export default async function VerifyPage({ searchParams }: VerifyPageProps) {
  const { token, code } = await searchParams;

  return (
    <main className="auth">
      <div className="auth-card">
        <Link className="auth-brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            V
          </span>
          <span>Vectorize</span>
        </Link>

        <h1 className="auth-title">Confirm sign-in</h1>

        {token || code ? (
          <>
            <p className="auth-copy">
              This link is valid only after you press the button. Opening it in a mail scanner does
              not consume it.
            </p>
            <button className="btn btn--primary" disabled style={{ width: "100%" }} type="button">
              Sign in
            </button>
            <p className="notice">
              Token consumption and session creation are the next S1-06/S1-07 slice. This screen
              already follows the scanner-safe GET/POST contract.
            </p>
          </>
        ) : (
          <>
            <p className="auth-copy">
              This sign-in link is incomplete. Request a new link and open it from your email.
            </p>
            <Link className="btn btn--primary" href="/login" style={{ width: "100%" }}>
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
