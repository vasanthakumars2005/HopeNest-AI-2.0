"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type Opportunity = {
  id: number;
  title: string;
  summary: string;
  category: string;
  status: string;
  source_name: string;
  source_url: string;
  discovered_at: string;
  last_checked_at: string | null;
  expires_at: string | null;
};

function csrfToken() {
  const entry = document.cookie.split("; ").find(value => value.startsWith("hn_csrf="));
  return entry ? decodeURIComponent(entry.slice("hn_csrf=".length)) : "";
}

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<Opportunity | null>(null);
  const [message, setMessage] = useState("Loading opportunity…");
  const [saved, setSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${API}/opportunities/id/${encodeURIComponent(params.id)}`)
      .then(async response => {
        if (!response.ok) throw new Error("This opportunity is unavailable or no longer verified.");
        return response.json() as Promise<Opportunity>;
      })
      .then(data => {
        setItem(data);
        setMessage("");
        fetch(`${API}/saved-opportunities`, { credentials: "include" })
          .then(async savedResponse => savedResponse.ok ? await savedResponse.json() : [])
          .then((list: Opportunity[]) => setSaved(list.some(value => value.id === data.id)))
          .catch(() => setSaved(false));
      })
      .catch(reason => setMessage(reason instanceof Error ? reason.message : "Opportunity unavailable."));
  }, [params.id]);

  async function toggleSaved() {
    if (!item) return;
    setSaving(true);
    setSaveMessage("");
    try {
      const response = await fetch(`${API}/saved-opportunities/${item.id}`, {
        method: saved ? "DELETE" : "POST",
        credentials: "include",
        headers: { "X-CSRF-Token": csrfToken() },
      });
      if (!response.ok) {
        if (response.status === 401) throw new Error("Sign in to save this opportunity.");
        throw new Error("Could not update your saved opportunities.");
      }
      setSaved(!saved);
    } catch (reason) {
      setSaveMessage(reason instanceof Error ? reason.message : "Could not save opportunity.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="auth-shell opportunity-detail-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      {item ? (
        <article className="auth-card opportunity-detail-card">
          <Link href="/opportunities" className="detail-back">← Back to opportunities</Link>
          <div className="opportunity-meta"><span className="verified-label">✓ Verified</span><span>{item.category}</span></div>
          <h1>{item.title}</h1>
          <p className="detail-summary">{item.summary}</p>
          <dl className="account-details">
            <div><dt>Source</dt><dd>{item.source_name}</dd></div>
            <div><dt>Last checked</dt><dd>{item.last_checked_at ? new Date(item.last_checked_at).toLocaleDateString() : "Not recorded"}</dd></div>
            <div><dt>Expiry</dt><dd>{item.expires_at ? new Date(item.expires_at).toLocaleDateString() : "No expiry date recorded"}</dd></div>
          </dl>
          <div className="detail-actions">
            <button className="secondary-button" onClick={toggleSaved} disabled={saving}>{saving ? "Saving…" : saved ? "Remove saved" : "Save opportunity"}</button>
            <a className="primary-button detail-source-button" href={item.source_url} target="_blank" rel="noreferrer">Open original source ↗</a>
          </div>
          {saveMessage && <p className="form-message" role="status">{saveMessage} {saveMessage.startsWith("Sign in") && <Link href="/login">Sign in ↗</Link>}</p>}
          <p className="detail-note">This page is an informational summary. Always confirm eligibility and current instructions with the original source.</p>
        </article>
      ) : <section className="auth-card"><p className="form-message" role="status">{message}</p><Link href="/opportunities">Return to the catalogue</Link></section>}
    </main>
  );
}
