"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: name, email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail ?? "Registration failed.");
      window.location.assign(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      <section className="auth-card">
        <div className="eyebrow">A fresh beginning</div>
        <h1>Create your account.</h1>
        <p className="auth-intro">Join HopeNest to keep your next steps in one place.</p>
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="display-name">Your name</label>
          <input id="display-name" value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={80} required />
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" value={email} onChange={event => setEmail(event.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" value={password} onChange={event => setPassword(event.target.value)} minLength={12} maxLength={128} required />
          <p className="password-hint">Use at least 12 characters.</p>
          {error && <p className="form-message" role="alert">{error}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? "Creating account…" : "Create account"} ↗</button>
        </form>
        <p className="auth-switch">Already registered? <Link href="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
