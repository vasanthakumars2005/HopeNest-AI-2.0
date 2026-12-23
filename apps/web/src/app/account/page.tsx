"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = "/api/v1";
type User = { id:number; display_name:string; email:string|null; phone:string|null; role:string; is_active:boolean };
type Opportunity = { id:number };

export default function AccountPage() {
  const [user,setUser]=useState<User|null>(null);
  const [count,setCount]=useState<number|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    Promise.all([
      fetch(`${API}/auth/me`,{credentials:"include",cache:"no-store"}),
      fetch(`${API}/opportunities?limit=100`,{credentials:"include",cache:"no-store"})
    ]).then(async ([profile,opportunities])=>{
      if(profile.status===401 || profile.status===403){ window.location.replace("/login?next=%2Faccount"); return; }
      if(!profile.ok) throw new Error("We couldn't load your account details.");
      const me=await profile.json() as User;
      setUser(me);
      if(opportunities.ok){const rows=await opportunities.json() as Opportunity[];setCount(rows.length);}
    }).catch(e=>setError(e instanceof Error?e.message:"Unable to load account details."))
      .finally(()=>setLoading(false));
  },[]);

  if(loading) return <main className="account-page"><p className="account-loading">Loading your HopeNest account…</p></main>;
  if(!user) return <main className="account-page"><section className="account-error"><h1>Account unavailable</h1><p>{error||"Please sign in to view your account."}</p><Link className="account-action" href="/login">Sign in</Link></section></main>;

  return <main className="account-page">
    <header className="topbar">
      <Link className="brand" href="/opportunities"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link>
      <nav><Link href="/opportunities">Opportunities</Link><Link href="/">Home</Link></nav>
      <span className="nav-cta">Hi, {user.display_name}</span>
    </header>
    <section className="account-hero">
      <div className="eyebrow"><span className="status-dot"/> YOUR PERSONAL SPACE</div>
      <h1>Welcome back,<br/><span>{user.display_name}.</span></h1>
      <p>Your HopeNest account and platform overview, all in one place.</p>
    </section>
    <section className="account-dashboard">
      <div className="account-profile-card">
        <div className="account-card-heading"><div><span className="account-kicker">YOUR PROFILE</span><h2>Account details</h2></div><span className="account-avatar">{user.display_name.trim().charAt(0).toUpperCase()}</span></div>
        <dl className="account-data">
          <div><dt>Full name</dt><dd>{user.display_name}</dd></div>
          <div><dt>Email address</dt><dd>{user.email||"Not provided"}</dd></div>
          <div><dt>Phone number</dt><dd>{user.phone||"Not provided"}</dd></div>
          <div><dt>Account ID</dt><dd>HN-{String(user.id).padStart(5,"0")}</dd></div>
          <div><dt>Account role</dt><dd>{user.role.replaceAll("_"," ")}</dd></div>
          <div><dt>Account status</dt><dd><span className={user.is_active?"account-status-active":"account-status-inactive"}>{user.is_active?"Active":"Inactive"}</span></dd></div>
        </dl>
        <p className="account-private-note">Your details are visible only within your signed-in account.</p>
      </div>
      <div className="account-side-column">
        <div className="account-overview-card"><span className="account-kicker">APPLICATION OVERVIEW</span><h2>Your HopeNest at a glance</h2>
          <div className="account-stat-grid"><div><strong>{count===null?"—":count}</strong><span>Verified opportunities</span></div><div><strong>1</strong><span>Signed-in account</span></div></div>
          <Link className="account-action" href="/opportunities">Explore opportunities <span>→</span></Link>
        </div>
        <div className="account-help-card"><span className="account-kicker">NEED A HAND?</span><h3>Your next step starts here.</h3><p>Browse support, learning and work opportunities from the HopeNest catalogue.</p><Link href="/opportunities">Go to opportunities ↗</Link></div>
      </div>
    </section>
    <footer className="account-footer"><span>HopeNest AI 2.0</span><span>People first. Progress at your pace.</span></footer>
  </main>;
}
