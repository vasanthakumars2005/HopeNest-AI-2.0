"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type Account = {
  id: number;
  email: string;
  display_name: string;
  role: string;
  is_active: boolean;
  is_email_verified: boolean;
};

function readCookie(name: string): string {
  const item = document.cookie.split("; ").find(value => value.startsWith(`${name}=`));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : "";
}

export default function AccountPage() {
  const [account, setAccount] = useState<Account | null>(null);
  const [message, setMessage] = useState("Loading your account…");

  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: "include" })
      .then(async response => {
        if (!response.ok) throw new Error("Please sign in to view your account.");
        return response.json() as Promise<Account>;
      })
      .then(data => {
        setAccount(data);
        setMessage("");
      })
      .catch(reason => setMessage(reason instanceof Error ? reason.message : "Account unavailable."));
  }, []);

  async function signOut() {
    const csrf = readCookie("hn_csrf");
    const response = await fetch(`${API}/auth/logout`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": csrf },
    });
    if (response.ok) window.location.assign("/");
    else setMessage("Could not sign out. Please refresh and try again.");
  }

  return (
    <main className="auth-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      <section className="auth-card account-card">
        <div className="eyebrow">Your HopeNest space</div>
        <h1>Account overview.</h1>
        {account ? (
          <>
            <p className="auth-intro">Welcome, {account.display_name}. Your account foundation is ready.</p>
            <dl className="account-details">
              <div><dt>Email</dt><dd>{account.email}</dd></div>
              <div><dt>Account role</dt><dd>{account.role.replaceAll("_", " ")}</dd></div>
              <div><dt>Email status</dt><dd>{account.is_email_verified ? "Verified" : "Verification pending"}</dd></div>
            </dl>
            <p className="account-note">Profile settings, saved opportunities and notifications are coming in the next development phase.</p>
            <button className="primary-button auth-submit" onClick={signOut}>Sign out</button>
          </>
        ) : <p className="form-message" role="status">{message} <Link href="/login">Sign in</Link></p>}
      </section>
    </main>
  );
}
