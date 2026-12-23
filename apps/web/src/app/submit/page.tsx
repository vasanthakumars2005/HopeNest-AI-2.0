"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

function csrfToken() {
  const entry = document.cookie.split("; ").find(value => value.startsWith("hn_csrf="));
  return entry ? decodeURIComponent(entry.slice("hn_csrf=".length)) : "";
}

export default function SubmitOpportunityPage() {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("community");
  const [sourceName, setSourceName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [sourceType, setSourceType] = useState("official");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`${API}/admin/opportunities`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken() },
        body: JSON.stringify({
          title, summary, category, source_name: sourceName,
          source_url: sourceUrl, source_type: sourceType,
          expires_at: expiresAt ? `${expiresAt}T23:59:59Z` : null,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail ?? "Submission failed.");
      setMessage("Opportunity submitted to the verification queue.");
      setTitle("");
      setSummary("");
      setSourceName("");
      setSourceUrl("");
      setExpiresAt("");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Submission failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <Link href="/" className="auth-brand"><span className="brand-mark">H</span> HopeNest <span className="brand-light">AI 2.0</span></Link>
      <section className="auth-card submit-card">
        <div className="eyebrow">Content administration</div>
        <h1>Submit an opportunity.</h1>
        <p className="auth-intro">Add the original source and enough detail for a reviewer to assess the listing. New submissions are unverified by default.</p>
        <form className="auth-form" onSubmit={submit}>
          <label htmlFor="title">Opportunity title</label>
          <input id="title" value={title} onChange={event => setTitle(event.target.value)} minLength={5} maxLength={180} required />
          <label htmlFor="summary">Description</label>
          <textarea id="summary" value={summary} onChange={event => setSummary(event.target.value)} minLength={20} maxLength={10000} required />
          <label htmlFor="category">Category</label>
          <select id="category" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="community">Community support</option>
            <option value="education">Education</option>
            <option value="employment">Employment</option>
            <option value="skills">Skills and training</option>
            <option value="public-programme">Public programme</option>
          </select>
          <label htmlFor="source-name">Source name</label>
          <input id="source-name" value={sourceName} onChange={event => setSourceName(event.target.value)} minLength={2} maxLength={160} required />
          <label htmlFor="source-url">Original source URL</label>
          <input id="source-url" type="url" value={sourceUrl} onChange={event => setSourceUrl(event.target.value)} required placeholder="https://…" />
          <label htmlFor="expires-at">Expiry date (optional)</label>
          <input id="expires-at" type="date" value={expiresAt} onChange={event => setExpiresAt(event.target.value)} />
          <label htmlFor="source-type">Source type</label>
          <select id="source-type" value={sourceType} onChange={event => setSourceType(event.target.value)}>
            <option value="official">Official</option>
            <option value="government">Government</option>
            <option value="education">Education</option>
            <option value="employer">Employer</option>
            <option value="community">Community</option>
            <option value="other">Other</option>
          </select>
          {message && <p className="form-message" role="status">{message}</p>}
          <button className="primary-button auth-submit" disabled={busy}>{busy ? "Submitting…" : "Submit for review"} ↗</button>
        </form>
        <p className="auth-switch"><Link href="/review">Open verification queue</Link></p>
      </section>
    </main>
  );
}
