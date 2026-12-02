"use client";

import { useState } from "react";

const genericMessage = "If this address can sign in, we sent you an email.";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);

    try {
      await fetch("/api/auth/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
    } finally {
      setMessage(genericMessage);
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label className="field" htmlFor="login-email">
        <span className="label">Email</span>
        <input
          autoComplete="email"
          className="input"
          id="login-email"
          inputMode="email"
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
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
        {pending ? "Sending…" : "Send sign-in link"}
      </button>

      {message ? (
        <p className="notice" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
