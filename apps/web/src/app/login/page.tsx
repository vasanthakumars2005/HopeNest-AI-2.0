"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API_BASE = "/api/v1";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Unable to sign in.");
      window.location.href = "/opportunities";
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
              <p>Continue your journey with a community built around possibility.</p>
            </div>

            <form onSubmit={submit} className="login-form">
              <label htmlFor="email">EMAIL ADDRESS</label>
              <div className="login-input-wrap">
                <span aria-hidden="true">✉</span>
                <input id="email" type="email" autoComplete="email" placeholder="you@example.com" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>

              <div className="login-password-label">
                <label htmlFor="password">PASSWORD</label>
                <Link href="/forgot-password">Forgot password?</Link>
              </div>
              <div className="login-input-wrap">
                <span aria-hidden="true">⌑</span>
                <input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} />
                <button className="login-show-password" type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "HIDE" : "SHOW"}</button>
              </div>

              {message && <p className="form-message login-error" role="alert">{message}</p>}
              <button className="login-submit" type="submit" disabled={busy}>
                <span>{busy ? "Signing you in…" : "Sign in to your account"}</span><b aria-hidden="true">↗</b>
              </button>
            </form>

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
