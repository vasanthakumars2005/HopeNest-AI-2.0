"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";
const roles = ["user", "moderator", "verification_team", "administrator"];

type User = {
  id: number;
  email: string;
  display_name: string;
  role: string;
  is_active: boolean;
  is_email_verified: boolean;
};

function csrfToken() {
  const entry = document.cookie.split("; ").find(value => value.startsWith("hn_csrf="));
  return entry ? decodeURIComponent(entry.slice("hn_csrf=".length)) : "";
}

function UserRow({ user, currentUserId }: { user: User; currentUserId: number }) {
  const [role, setRole] = useState(user.role);
  const [active, setActive] = useState(user.is_active);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const canEdit = user.id !== currentUserId && roles.includes(user.role);

  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/admin/users/${user.id}/role`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken() },
        body: JSON.stringify({ role }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Role update failed.");
      setMessage("Role saved");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Role update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleStatus() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/admin/users/${user.id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken() },
        body: JSON.stringify({ is_active: !active }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail ?? "Account status update failed.");
      setActive(Boolean(data.is_active));
      setMessage("Status saved");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Account status update failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="admin-user-row">
      <div className="admin-user-identity">
        <strong>{user.display_name}</strong>
        <span>{user.email}</span>
        <small>{user.is_email_verified ? "Email verified" : "Email pending"} · {active ? "Active" : "Suspended"}</small>
      </div>
      <div className="admin-role-controls">
        {canEdit ? (
          <>
            <select aria-label={`Role for ${user.email}`} value={role} onChange={event => setRole(event.target.value)}>
              {roles.map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
            </select>
            <button className="secondary-button" onClick={save} disabled={busy || role === user.role}>{busy ? "Saving…" : "Save role"}</button>
            <button className="secondary-button" onClick={toggleStatus} disabled={busy}>{active ? "Suspend" : "Reactivate"}</button>
          </>
        ) : <span className="admin-role-label">{user.role.replaceAll("_", " ")}</span>}
        {message && <small role="status">{message}</small>}
      </div>
    </article>
  );
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [message, setMessage] = useState("Loading administrator tools…");

  useEffect(() => {
    Promise.all([
      fetch(`${API}/auth/me`, { credentials: "include" }),
      fetch(`${API}/admin/users?limit=100`, { credentials: "include" }),
    ]).then(async ([meResponse, usersResponse]) => {
      if (!meResponse.ok || !usersResponse.ok) {
        throw new Error("This page requires an authenticated super-administrator account.");
      }
      const [me, list] = await Promise.all([meResponse.json(), usersResponse.json()]);
      setCurrentUserId(me.id);
      setUsers(list as User[]);
      setMessage("");
    }).catch(reason => setMessage(reason instanceof Error ? reason.message : "Unable to load users."));
  }, []);

  return (
    <main className="opportunities-shell">
      <header className="topbar">
        <Link className="brand" href="/"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link>
        <nav><Link href="/account">My account</Link><Link href="/review">Verification</Link></nav>
      </header>
      <section className="opportunities-intro">
        <div className="eyebrow"><span className="status-dot" /> Super-administrator tools</div>
        <h1>Manage access<br /><span>responsibly.</span></h1>
        <p>Review account roles and grant only the access required. Super-administrator promotion is intentionally excluded from this screen.</p>
      </section>
      <section className="admin-users-content">
        {message && <div className="catalogue-empty"><p>{message}</p><Link href="/login">Go to sign in ↗</Link></div>}
        {!message && users.map(user => <UserRow key={user.id} user={user} currentUserId={currentUserId ?? -1} />)}
      </section>
    </main>
  );
}
