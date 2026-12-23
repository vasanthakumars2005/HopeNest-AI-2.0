"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type SavedOpportunity = { id: number; title: string; category: string; source_name: string; };
type AccountSession = { id: number; created_at: string; expires_at: string; is_current: boolean; };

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
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [savedOpportunities, setSavedOpportunities] = useState<SavedOpportunity[]>([]);
  const [sessions, setSessions] = useState<AccountSession[]>([]);

  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: "include" })
      .then(async response => {
        if (!response.ok) throw new Error("Please sign in to view your account.");
        return response.json() as Promise<Account>;
      })
      .then(data => {
        setAccount(data);
        setDraftName(data.display_name);
        setMessage("");
        fetch(`${API}/saved-opportunities`, { credentials: "include" })
          .then(async response => response.ok ? await response.json() : [])
          .then((items: SavedOpportunity[]) => setSavedOpportunities(items))
          .catch(() => setSavedOpportunities([]));
        fetch(`${API}/auth/sessions`, { credentials: "include" })
          .then(async response => response.ok ? await response.json() : [])
          .then((items: AccountSession[]) => setSessions(items))
          .catch(() => setSessions([]));
      })
      .catch(reason => setMessage(reason instanceof Error ? reason.message : "Account unavailable."));
  }, []);



  async function revokeSession(session: AccountSession) {
    const response = await fetch(`${API}/auth/sessions/${session.id}/revoke`, {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": readCookie("hn_csrf") },
    });
    if (response.ok) {
      if (session.is_current) window.location.assign("/login");
      else setSessions(current => current.filter(item => item.id !== session.id));
    } else {
      setMessage("Could not revoke that session. Please refresh and try again.");
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/auth/me`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": readCookie("hn_csrf") },
        body: JSON.stringify({ display_name: draftName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail ?? "Profile update failed.");
      setAccount(result as Account);
      setEditing(false);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Profile update failed.");
    } finally {
      setSaving(false);
    }
  }


  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setChangingPassword(true);
    setPasswordMessage("");
    try {
      const response = await fetch(`${API}/auth/password`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": readCookie("hn_csrf") },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail ?? "Password update failed.");
      setCurrentPassword("");
      setNewPassword("");
      setPasswordMessage("Password updated. Other active sessions have been signed out.");
    } catch (reason) {
      setPasswordMessage(reason instanceof Error ? reason.message : "Password update failed.");
    } finally {
      setChangingPassword(false);
    }
  }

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
            <section className="saved-opportunities">
              <h2>Saved opportunities</h2>
              {savedOpportunities.length ? savedOpportunities.map(item => <Link key={item.id} href={`/opportunities/${item.id}`}><span>{item.title}</span><small>{item.category} · {item.source_name}</small></Link>) : <p>No saved opportunities yet. Browse the catalogue to save one.</p>}
            </section>
            <section className="saved-opportunities account-sessions">
              <h2>Active sessions</h2>
              {sessions.length ? sessions.map(session => <div className="session-row" key={session.id}><span>{session.is_current ? "This device" : "Other session"}<small>Signed in {new Date(session.created_at).toLocaleString()}</small></span><button className="secondary-button" onClick={() => revokeSession(session)}>Revoke</button></div>) : <p>No active sessions found.</p>}
            </section>
            <div className="account-links">
              <Link href="/opportunities">Browse opportunities</Link>
              {["verification_team", "administrator", "super_administrator"].includes(account.role) && <Link href="/review">Verification queue</Link>}
              {["administrator", "super_administrator"].includes(account.role) && <Link href="/submit">Submit opportunity</Link>}
              {account.role === "super_administrator" && <Link href="/admin/users">Manage users</Link>}
            </div>
            {editing ? (
              <form className="profile-edit-form" onSubmit={saveProfile}>
                <label htmlFor="profile-name">Display name</label>
                <input id="profile-name" value={draftName} onChange={event => setDraftName(event.target.value)} minLength={2} maxLength={80} required />
                {message && <p className="form-message" role="alert">{message}</p>}
                <div className="profile-actions"><button className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button><button type="button" className="secondary-button" onClick={() => { setEditing(false); setDraftName(account?.display_name ?? ""); }}>Cancel</button></div>
              </form>
            ) : <button className="secondary-button profile-edit" onClick={() => setEditing(true)}>Edit display name</button>}
            <form className="profile-edit-form password-change-form" onSubmit={changePassword}>
              <h2>Change password</h2>
              <label htmlFor="current-password">Current password</label>
              <input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} required />
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={newPassword} onChange={event => setNewPassword(event.target.value)} required />
              {passwordMessage && <p className="form-message" role="status">{passwordMessage}</p>}
              <button className="secondary-button" disabled={changingPassword}>{changingPassword ? "Updating…" : "Update password"}</button>
            </form>
            {!editing && <button className="primary-button auth-submit" onClick={signOut}>Sign out</button>}
          </>
        ) : <p className="form-message" role="status">{message} <Link href="/login">Sign in</Link></p>}
      </section>
    </main>
  );
}
