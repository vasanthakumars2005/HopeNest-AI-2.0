"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") ?? "");
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirm) {
      setMessage("The passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/auth/password/reset`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Password reset failed.");
      setMessage("Your password has been reset. Please sign in again.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Password reset failed.");
    } finally { setBusy(false); }
  }

  return (
    <main className="auth-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      <section className="auth-card">
        <div className="eyebrow">Account recovery</div>
        <h1>Choose a new password.</h1>
        <p className="auth-intro">Your new password must contain at least 12 characters.</p>
        <form onSubmit={submit} className="auth-form">
          <label htmlFor="password">New password</label>
          <input id="password" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} />
          <label htmlFor="confirm">Confirm new password</label>
          <input id="confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirm} onChange={event => setConfirm(event.target.value)} />
          <button className="primary-button auth-submit" type="submit" disabled={busy || !token}>{busy ? "Resetting…" : "Reset password"} ↗</button>
        </form>
        {message && <p className="form-message" role="status">{message}</p>}
        <p className="auth-switch"><Link href="/login">Return to sign in</Link></p>
      </section>
    </main>
  );
}
