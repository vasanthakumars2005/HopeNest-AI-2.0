"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export default function VerifyEmailPage() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("Check your inbox for a verification link.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setToken(params.get("token") ?? "");
    setEmail(params.get("email") ?? "");
  }, []);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/auth/verify-email`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Verification failed.");
      setMessage("Your email is verified. You can now sign in.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Verification failed.");
    } finally { setBusy(false); }
  }

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/auth/resend-verification`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error("Unable to request another email.");
      setMessage("If this account can receive a verification email, new instructions will be sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to request another email.");
    } finally { setBusy(false); }
  }

  return (
    <main className="auth-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      <section className="auth-card">
        <div className="eyebrow">One more step</div>
        <h1>Verify your email.</h1>
        <p className="auth-intro">Use the link sent to your email address to activate your account.</p>
        {token ? (
          <form onSubmit={verify} className="auth-form">
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Verifying…" : "Verify email"} ↗</button>
          </form>
        ) : (
          <form onSubmit={resend} className="auth-form">
            <label htmlFor="email">Email address</label>
            <input id="email" type="email" required value={email} onChange={event => setEmail(event.target.value)} />
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Sending…" : "Resend verification email"} ↗</button>
          </form>
        )}
        {message && <p className="form-message" role="status">{message}</p>}
        <p className="auth-switch"><Link href="/login">Return to sign in</Link></p>
      </section>
    </main>
  );
}
