"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const API = "/api/v1";

type CurrentUser = { id: number; display_name: string; role: string };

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

export default function OpportunitiesPage() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: "include", cache: "no-store" })
      .then(response => response.ok ? response.json() as Promise<CurrentUser> : null)
      .then(setCurrentUser)
      .catch(() => setCurrentUser(null));

    fetch(`${API}/opportunities?limit=100`)
      .then(async response => {
        if (!response.ok) throw new Error("The opportunity catalogue is temporarily unavailable.");
        return response.json() as Promise<Opportunity[]>;
      })
      .then(setItems)
      .catch(reason => setError(reason instanceof Error ? reason.message : "Unable to load opportunities."))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(items.map(item => item.category))).sort()],
    [items],
  );
  const filtered = items.filter(item => {
    const matchesCategory = category === "all" || item.category === category;
    const text = `${item.title} ${item.summary} ${item.source_name}`.toLowerCase();
    return matchesCategory && text.includes(query.toLowerCase());
  });

  return (
    <main className="opportunities-shell">
      <header className="topbar">
        <Link className="brand" href="/"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link>
        <nav><Link href="/">Home</Link><Link href="/account">My account</Link></nav>
        {currentUser ? <span className="nav-cta" aria-label={`Signed in as ${currentUser.display_name}`}>Hi, {currentUser.display_name}</span> : <Link className="nav-cta" href="/login">Sign in ↗</Link>}
      </header>
      <section className="opportunities-intro">
        <div className="eyebrow"><span className="status-dot" /> Source-aware discovery</div>
        <h1>Opportunities,<br /><span>with clarity.</span></h1>
        <p>Explore opportunities that have passed the platform’s verification review. Every listing links back to its source.</p>
      </section>
      <section className="opportunities-content">
        <div className="catalogue-toolbar">
          <input aria-label="Search opportunities" placeholder="Search opportunities…" value={query} onChange={event => setQuery(event.target.value)} />
          <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
            {categories.map(value => <option key={value} value={value}>{value === "all" ? "All categories" : value}</option>)}
          </select>
        </div>
        {loading && <p className="catalogue-state">Loading verified opportunities…</p>}
        {error && <p className="catalogue-state form-message" role="alert">{error}</p>}
        {!loading && !error && filtered.length === 0 && (
          <div className="catalogue-empty"><span>✳</span><h2>No verified listings yet.</h2><p>We’ll show opportunities here when source evidence has been reviewed. We won’t fill this page with unverified claims.</p></div>
        )}
        <div className="opportunity-list">
          {filtered.map(item => (
            <article className="opportunity-card" key={item.id}>
              <div className="opportunity-meta"><span className="verified-label">✓ Verified</span><span>{item.category}</span></div>
              <h2><Link href={`/opportunities/${item.id}`}>{item.title}</Link></h2>
              <p>{item.summary}</p>
              <div className="opportunity-source">
                <span>Source: {item.source_name}</span>
                <a href={item.source_url} target="_blank" rel="noreferrer">View original source ↗</a>
              </div>
              <small>Last checked: {item.last_checked_at ? new Date(item.last_checked_at).toLocaleDateString() : "Not recorded"}{item.expires_at ? ` · Expires: ${new Date(item.expires_at).toLocaleDateString()}` : ""}</small>
            </article>
          ))}
        </div>
      </section>
      <footer><Link className="brand footer-brand" href="/"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link><p>Trust begins with clear sources.</p></footer>
    </main>
  );
}
