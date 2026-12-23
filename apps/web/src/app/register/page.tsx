"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = "/api/v1";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      window.location.assign("/login?registered=1");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Registration failed.");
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
            <div className="console-aside-label"><span /> HOPE BEGINS WITH A CONNECTION</div>
            <h1>Make room<br />for <em>what's next.</em></h1>
            <p>Create your HopeNest account and bring support, resources and new opportunities a little closer.</p>
            <div className="console-feature-list">
              <div><span className="console-feature-icon">⌘</span><p><strong>One place to begin</strong><small>Keep your journey and opportunities together.</small></p></div>
              <div><span className="console-feature-icon">↗</span><p><strong>Discover what’s possible</strong><small>Explore trusted support and useful resources.</small></p></div>
              <div><span className="console-feature-icon">◇</span><p><strong>Built around people</strong><small>A thoughtful space for community progress.</small></p></div>
            </div>
          </div>
          <div className="console-aside-bottom"><span>HOPE NEST / COMMUNITY PLATFORM</span><span>EST. 2026</span></div>
        </section>

        <section className="console-auth-main">
          <div className="console-register-card">
            <div className="console-register-overline"><span className="console-register-spark">✳</span> CREATE YOUR ACCOUNT</div>
            <h2>Get started with<br />HopeNest.</h2>
            <p className="console-register-subtitle">A few details and you're ready to explore.</p>

            <form onSubmit={submit} className="console-register-form">
              <label htmlFor="display-name">FULL NAME</label>
              <div className="console-register-input"><span>♙</span><input id="display-name" type="text" autoComplete="name" placeholder="Enter your name" value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={80} required /></div>

              <label htmlFor="register-email">EMAIL ADDRESS</label>
              <div className="console-register-input"><span>✉</span><input id="register-email" type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={event => setEmail(event.target.value)} required /></div>

              <div className="console-register-password-heading"><label htmlFor="register-password">PASSWORD</label><span>12+ characters</span></div>
              <div className="console-register-input"><span>⌑</span><input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a strong password" value={password} onChange={event => setPassword(event.target.value)} minLength={12} maxLength={128} required /><button type="button" onClick={() => setShowPassword(value => !value)}>{showPassword ? "HIDE" : "SHOW"}</button></div>
              <p className="console-register-hint">Use at least 12 characters. Avoid using a password you use elsewhere.</p>

              {error && <p className="form-message console-register-error" role="alert">{error}</p>}
              <button className="console-register-submit" type="submit" disabled={busy}><span>{busy ? "Creating your account…" : "Create account"}</span><b>→</b></button>
            </form>

            <div className="console-register-terms">By creating an account, you agree to use HopeNest responsibly and respectfully.</div>
            <div className="console-register-footer"><span>Already part of HopeNest?</span><Link href="/login">Sign in instead</Link></div>
          </div>
          <div className="console-main-foot"><span>© 2026 HopeNest AI 2.0</span><span>Secure account creation <i>●</i></span></div>
        </section>
      </div>
    </main>
  );
}
