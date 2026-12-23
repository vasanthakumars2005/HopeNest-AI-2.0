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

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const [item, setItem] = useState<Opportunity | null>(null);
  const [message, setMessage] = useState("Loading opportunity…");

  useEffect(() => {
    fetch(`${API}/opportunities/id/${encodeURIComponent(params.id)}`)
      .then(async response => {
        if (!response.ok) throw new Error("This opportunity is unavailable or no longer verified.");
        return response.json() as Promise<Opportunity>;
      })
      .then(data => {
        setItem(data);
        setMessage("");
      })
      .catch(reason => setMessage(reason instanceof Error ? reason.message : "Opportunity unavailable."));
  }, [params.id]);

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
          <a className="primary-button detail-source-button" href={item.source_url} target="_blank" rel="noreferrer">Open original source ↗</a>
          <p className="detail-note">This page is an informational summary. Always confirm eligibility and current instructions with the original source.</p>
        </article>
      ) : <section className="auth-card"><p className="form-message" role="status">{message}</p><Link href="/opportunities">Return to the catalogue</Link></section>}
    </main>
  );
}
