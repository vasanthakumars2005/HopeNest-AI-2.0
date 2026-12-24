"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = "/api/v1";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    if (!/^[0-9]{6}$/.test(pin)) { setError("Enter exactly six digits for your PIN."); setBusy(false); return; }
    if (pin !== confirmPin) { setError("Your PIN entries do not match."); setBusy(false); return; }
    try {
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: name, ...(contact.includes("@") ? { email: contact.trim() } : { phone: contact.trim() }), pin }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.detail ?? "Registration failed. Please try again.");
      if (!result) throw new Error("The server returned an unreadable response. Please try again.");
      window.location.assign("/opportunities");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="console-auth-page">
      <header className="console-auth-topbar">
        <Link href="/" className="console-auth-brand"><span className="console-auth-symbol">H</span><span>HopeNest <small>AI 2.0</small></span></Link>
        <div className="console-auth-top-actions"><span>Already have an account?</span><Link href="/login">Sign in <b>↗</b></Link></div>
      </header>

      <div className="console-auth-layout">
        <section className="console-auth-aside">
          <div className="console-aside-orb orb-one" /><div className="console-aside-orb orb-two" />
          <div className="console-aside-content">
            <div className="console-aside-label"><span /> WELCOME TO YOUR HOPE NEST</div>
            <h1>A place to<br /><em>begin again.</em></h1>
            <p>One simple account brings trusted support, useful resources and new possibilities a little closer.</p>
            <div className="console-feature-list">
              <div><span className="console-feature-icon">⌂</span><p><strong>A welcoming home</strong><small>Your journey begins in one thoughtful place.</small></p></div>
              <div><span className="console-feature-icon">✧</span><p><strong>Room to grow</strong><small>Explore support, learning and opportunities.</small></p></div>
              <div><span className="console-feature-icon">♡</span><p><strong>People come first</strong><small>Move forward at a pace that feels right.</small></p></div>
            </div>
          </div>
          <div className="console-aside-bottom"><span>HOPE NEST / COMMUNITY PLATFORM</span><span>EST. 2026</span></div>
        </section>

        <section className="console-auth-main">
          <div className="console-register-card">
            <div className="console-register-overline"><span className="console-register-spark">✳</span> CREATE YOUR ACCOUNT</div>
            <h2>Get started with<br />HopeNest.</h2>
            <p className="console-register-subtitle">Choose your email or phone number and create a private six-digit PIN.</p>

            <form onSubmit={submit} className="console-register-form">
              <label htmlFor="display-name">FULL NAME</label>
              <div className="console-register-input"><span>♙</span><input id="display-name" type="text" autoComplete="name" placeholder="Enter your name" value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={80} required /></div>

              <label htmlFor="register-contact">EMAIL ADDRESS OR PHONE NUMBER</label>
              <div className="console-register-input"><span>✉</span><input id="register-contact" type="text" autoComplete="username" placeholder="you@example.com or +91 98765 43210" value={contact} onChange={event => setContact(event.target.value)} required /></div>

              <div className="console-register-password-heading"><label htmlFor="register-pin">CREATE SIX-DIGIT PIN</label><span>Numbers only</span></div>
              <div className="console-register-input"><span>⌑</span><input id="register-pin" type="password" inputMode="numeric" autoComplete="new-password" placeholder="Enter six digits" value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))} minLength={6} maxLength={6} pattern="[0-9]{6}" required /></div>
              <label htmlFor="confirm-pin">CONFIRM SIX-DIGIT PIN</label>
              <div className="console-register-input"><span>⌑</span><input id="confirm-pin" type="password" inputMode="numeric" autoComplete="new-password" placeholder="Enter your PIN again" value={confirmPin} onChange={event => setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 6))} minLength={6} maxLength={6} pattern="[0-9]{6}" required /></div>
              <p className="console-register-hint">Your PIN is securely hashed. No email or SMS verification is required.</p>

              {error && <p className="form-message console-register-error" role="alert">{error}</p>}
              <button className="console-register-submit" type="submit" disabled={busy}><span>{busy ? "Creating your account…" : "Create account"}</span><b>→</b></button>
            </form>

            <div className="console-register-terms">By creating an account, you agree to use HopeNest responsibly and respectfully.</div>
            <div className="console-register-footer"><span>Already part of HopeNest?</span><Link href="/login">Sign in instead</Link></div>
          </div>
          <div className="console-main-foot"><span>© 2026 HopeNest AI 2.0</span><span>PIN-protected account <i>●</i></span></div>
        </section>
      </div>
    </main>
  );
}
