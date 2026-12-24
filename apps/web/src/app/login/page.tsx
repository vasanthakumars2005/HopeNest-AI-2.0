"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API_BASE = "/api/v1";

export default function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [legacyPassword, setLegacyPassword] = useState("");
  const [legacyMode, setLegacyMode] = useState(false);
  
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API_BASE}/auth/${legacyMode ? "pin/upgrade" : "login"}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(legacyMode ? { identifier, current_password: legacyPassword, pin } : { identifier, pin }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.detail ?? "Unable to sign in. Please try again.");
      if (!data) throw new Error("The server returned an unreadable response. Please try again.");
      const meResponse = await fetch(`${API_BASE}/auth/me`, { credentials: "include", cache: "no-store" });
      const me = meResponse.ok ? await meResponse.json() : null;
      window.location.href = me && !me.onboarding_completed && !me.onboarding_skipped ? "/onboarding" : "/account";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <Link href="/" className="login-brand">
        <span className="brand-mark">H</span>
        <span className="login-brand-name">HopeNest <small>AI 2.0</small></span>
      </Link>

      <div className="login-layout">
        <section className="login-story">
          <div className="login-story-glow" />
          <div className="login-story-top">
            <span className="login-live-dot" /> A little hope can change everything
          </div>
          <div className="login-story-copy">
            <div className="login-kicker">WELCOME TO YOUR NEXT CHAPTER</div>
            <h1>Good to have<br />you <em>back.</em></h1>
            <p>Your next opportunity, a helping hand, or a fresh beginning could be just around the corner.</p>
          </div>
          <div className="login-illustration" aria-hidden="true">
            <div className="login-illustration-ring ring-a" />
            <div className="login-illustration-ring ring-b" />
            <div className="login-sun" />
            <div className="login-mountain mountain-a" />
            <div className="login-mountain mountain-b" />
            <div className="login-plant"><i /><i /><i /><b /></div>
            <div className="login-floating-note note-one"><span>✦</span> New possibilities</div>
            <div className="login-floating-note note-two"><span>♡</span> Community first</div>
          </div>
          <div className="login-story-footer">
            <span>01 <i /> 03</span>
            <span>SUPPORT · OPPORTUNITY · POSSIBILITY</span>
          </div>
        </section>

        <section className="login-panel">
          <div className="login-panel-inner">
            <div className="login-panel-heading">
              <div className="login-icon">✳</div>
              <div className="eyebrow">YOUR SPACE IS READY</div>
              <h2>Sign in to<br />HopeNest.</h2>
              <p>Use your email or phone number and six-digit PIN. No verification code or waiting.</p>
            </div>

            <form onSubmit={submit} className="login-form">
              <label htmlFor="identifier">EMAIL ADDRESS OR PHONE NUMBER</label>
              <div className="login-input-wrap"><span aria-hidden="true">✉</span><input id="identifier" type="text" autoComplete="username" placeholder="you@example.com or +91 98765 43210" required value={identifier} onChange={event => setIdentifier(event.target.value)} /></div>
              {legacyMode && <>
                <label htmlFor="legacy-password">CURRENT PASSWORD (ONE-TIME SETUP)</label>
                <div className="login-input-wrap"><span aria-hidden="true">⌑</span><input id="legacy-password" type="password" autoComplete="current-password" placeholder="Your previous password" required value={legacyPassword} onChange={event => setLegacyPassword(event.target.value)} /></div>
              </>}
              <label htmlFor="login-pin">{legacyMode ? "CREATE YOUR SIX-DIGIT PIN" : "SIX-DIGIT PIN"}</label>
              <div className="login-input-wrap"><span aria-hidden="true">⌑</span><input id="login-pin" type="password" inputMode="numeric" autoComplete="current-password" placeholder="Enter six digits" required minLength={6} maxLength={6} pattern="[0-9]{6}" value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))} /></div>
              {message && <p className="form-message login-error" role="alert">{message}</p>}
              <button className="login-submit" type="submit" disabled={busy}><span>{busy ? "Please wait…" : legacyMode ? "Activate PIN and sign in" : "Sign in to HopeNest"}</span><b aria-hidden="true">↗</b></button>
            </form>
            <button type="button" className="login-create-account" onClick={() => { setLegacyMode(value => !value); setMessage(""); }}>{legacyMode ? "Back to PIN sign in" : "Existing account? Set up your six-digit PIN"}</button>

            <div className="login-divider"><span>NEW TO THE COMMUNITY?</span></div>
            <Link className="login-create-account" href="/register">Create your HopeNest account <span>→</span></Link>
            <div className="login-security"><span>♧</span><p><strong>Your privacy matters.</strong><br />Your account is protected with secure sign-in.</p></div>
          </div>
          <div className="login-panel-bottom"><span>© 2026 HopeNest AI</span><Link href="/">Back to home ↗</Link></div>
        </section>
      </div>
    </main>
  );
}
