"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/auth/password/forgot`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error("Unable to process the request.");
      setMessage("If an active account matches that address, password reset instructions will be sent.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to process the request.");
    } finally { setBusy(false); }
  }

  return (
    <main className="auth-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      <section className="auth-card">
        <div className="eyebrow">Account recovery</div>
        <h1>Reset your password.</h1>
        <p className="auth-intro">Enter your account email. If it matches an active account, we’ll send a secure reset link.</p>
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} />
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Requesting…" : "Send reset link"} ↗</button>
        </form>
        {message && <p className="form-message" role="status">{message}</p>}
        <p className="auth-switch"><Link href="/login">Return to sign in</Link></p>
      </section>
    </main>
  );
}
