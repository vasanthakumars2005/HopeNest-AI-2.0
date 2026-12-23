"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

type ReviewItem = {
  id: number;
  title: string;
  summary: string;
  category: string;
  status: string;
  source_name: string;
  source_url: string;
};

function csrfToken() {
  const entry = document.cookie.split("; ").find(value => value.startsWith("hn_csrf="));
  return entry ? decodeURIComponent(entry.slice("hn_csrf=".length)) : "";
}

function ReviewCard({ item, onComplete }: { item: ReviewItem; onComplete: (id: number) => void }) {
  const [decision, setDecision] = useState("verified");
  const [notes, setNotes] = useState("");
  const [evidence, setEvidence] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/opportunities/${item.id}/reviews`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken() },
        body: JSON.stringify({
          decision,
          notes,
          evidence_url: evidence.trim() || null,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail ?? "Review could not be saved.");
      onComplete(item.id);
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Review could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="review-card">
      <div className="opportunity-meta"><span>{item.category}</span><span>{item.status.replaceAll("_", " ")}</span></div>
      <h2>{item.title}</h2>
      <p>{item.summary}</p>
      <p className="review-source">Source: <a href={item.source_url} target="_blank" rel="noreferrer">{item.source_name} ↗</a></p>
      <form className="review-form" onSubmit={submit}>
        <label htmlFor={`decision-${item.id}`}>Review decision</label>
        <select id={`decision-${item.id}`} value={decision} onChange={event => setDecision(event.target.value)}>
          <option value="verified">Verify</option>
          <option value="pending_review">Keep pending</option>
          <option value="rejected">Reject</option>
          <option value="expired">Mark expired</option>
        </select>
        <label htmlFor={`notes-${item.id}`}>Review notes</label>
        <textarea id={`notes-${item.id}`} value={notes} onChange={event => setNotes(event.target.value)} minLength={10} maxLength={5000} required placeholder="Explain what you checked and why…" />
        <label htmlFor={`evidence-${item.id}`}>Evidence URL {decision === "verified" ? "(required)" : "(optional)"}</label>
        <input id={`evidence-${item.id}`} type="url" value={evidence} onChange={event => setEvidence(event.target.value)} required={decision === "verified"} placeholder="https://official-source.example/notice" />
        {message && <p className="form-message" role="alert">{message}</p>}
        <button className="primary-button review-submit" disabled={busy}>{busy ? "Saving review…" : "Save review"} ↗</button>
      </form>
    </article>
  );
}

export default function ReviewPage() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch(`${API}/opportunities/review-queue`, { credentials: "include" })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 401 || response.status === 403
          ? "Sign in with a verification-team or administrator account to access this queue."
          : "The review queue is unavailable.");
        return response.json() as Promise<ReviewItem[]>;
      })
      .then(setItems)
      .catch(reason => setMessage(reason instanceof Error ? reason.message : "Review queue unavailable."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="opportunities-shell">
      <header className="topbar">
        <Link className="brand" href="/"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link>
        <nav><Link href="/opportunities">Public catalogue</Link><Link href="/account">My account</Link></nav>
      </header>
      <section className="opportunities-intro">
        <div className="eyebrow"><span className="status-dot" /> Internal verification</div>
        <h1>Review with<br /><span>evidence.</span></h1>
        <p>Check the original source, record your reasoning and only verify an opportunity when the evidence supports it.</p>
      </section>
      <section className="review-content">
        {loading && <p className="catalogue-state">Loading review queue…</p>}
        {message && <div className="catalogue-empty"><p>{message}</p><Link href="/login">Go to sign in ↗</Link></div>}
        {!loading && !message && items.length === 0 && <div className="catalogue-empty"><span>✓</span><h2>Queue is clear.</h2><p>There are no unreviewed or pending opportunities at the moment.</p></div>}
        <div className="review-list">
          {items.map(item => <ReviewCard key={item.id} item={item} onComplete={id => setItems(current => current.filter(value => value.id !== id))} />)}
        </div>
      </section>
    </main>
  );
}
