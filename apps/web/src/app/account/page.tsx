"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const API = "/api/v1";
type User = { id:number; display_name:string; email:string|null; phone:string|null; role:string; is_active:boolean; profile_data?:Record<string, any> };
type Opportunity = { id:number; title:string; category:string; source_name:string; source_url:string };

export default function AccountPage() {
  const [user,setUser]=useState<User|null>(null);
  const [catalogueCount,setCatalogueCount]=useState<number|null>(null);
  const [saved,setSaved]=useState<Opportunity[]>([]);
  const [savedError,setSavedError]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");

  useEffect(()=>{
    let active=true;
    async function loadDashboard(){
      try {
        const profile=await fetch(`${API}/auth/me`,{credentials:"include",cache:"no-store"});
        if(profile.status===401 || profile.status===403){ window.location.replace("/login?next=%2Faccount"); return; }
        if(!profile.ok) throw new Error("We couldn't load your account details.");
        const me=await profile.json() as User;
        if(!active)return;
        setUser(me);

        const [catalogueResponse,savedResponse]=await Promise.all([
          fetch(`${API}/opportunities?limit=100`,{cache:"no-store"}),
          fetch(`${API}/saved-opportunities`,{credentials:"include",cache:"no-store"})
        ]);
        if(catalogueResponse.ok){
          const rows=await catalogueResponse.json() as Opportunity[];
          if(active)setCatalogueCount(rows.length);
        }
        if(savedResponse.ok){
          const rows=await savedResponse.json() as Opportunity[];
          if(active)setSaved(rows);
        } else if(active) setSavedError("Your saved opportunities could not be loaded right now.");
      } catch(e) {
        if(active)setError(e instanceof Error?e.message:"Unable to load your dashboard.");
      } finally {
        if(active)setLoading(false);
      }
    }
    loadDashboard();
    return ()=>{active=false;};
  },[]);

  if(loading) return <main className="account-page"><p className="account-loading">Loading your personal dashboard…</p></main>;
  if(!user) return <main className="account-page"><section className="account-error"><h1>Dashboard unavailable</h1><p>{error||"Please sign in to view your personal dashboard."}</p><Link className="account-action" href="/login">Sign in</Link></section></main>;

  const preferences=user.profile_data||{};
  const profileFields=[preferences.age,preferences.district,preferences.state,preferences.preferred_language,preferences.education,preferences.current_status,preferences.job_interest?.length,preferences.top_priorities?.length];
  const profilePercent=Math.round(profileFields.filter(Boolean).length/profileFields.length*100);

  return <main className="account-page">
    <header className="topbar">
      <Link className="brand" href="/opportunities"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link>
      <nav><Link href="/opportunities">Opportunities</Link><Link href="/onboarding">Edit preferences</Link><Link href="/">Home</Link></nav>
      <span className="nav-cta">Hi, {user.display_name}</span>
    </header>
    <section className="account-hero">
      <div className="eyebrow"><span className="status-dot"/> YOUR PERSONAL DASHBOARD</div>
      <h1>Welcome back,<br/><span>{user.display_name}.</span></h1>
      <p>Your dashboard is built from the details and activity saved to your HopeNest account.</p>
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
        <p className="account-private-note">This information is retrieved from your signed-in account, not shared with other users.</p>
      </div>
      <div className="account-side-column">
        <div className="account-overview-card"><span className="account-kicker">YOUR ACTIVITY</span><h2>Your HopeNest at a glance</h2>
          <div className="account-stat-grid">
            <div><strong>{saved.length}</strong><span>Opportunities you saved</span></div>
            <div><strong>{catalogueCount===null?"—":catalogueCount}</strong><span>Verified opportunities available</span></div>
          </div>
          <Link className="account-action" href="/opportunities">Explore opportunities <span>→</span></Link>
        </div>
        <div className="account-help-card"><span className="account-kicker">PROFILE COMPLETION</span><h3>{profilePercent}% complete</h3><p>{profilePercent===100?"Your basic account details are in place.":"Add the missing basic details when profile editing becomes available."}</p><div role="progressbar" aria-label="Profile completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={profilePercent} style={{height:8,background:"#e9e5df",borderRadius:99,overflow:"hidden"}}><div style={{height:"100%",width:`${profilePercent}%`,background:"#557b68",borderRadius:99}}/></div></div>
      </div>
    </section>
    <section className="account-profile-card" style={{marginTop:24}}>
      <div className="account-card-heading"><div><span className="account-kicker">YOUR PREFERENCES</span><h2>What matters to you</h2></div><Link href="/onboarding">Edit answers ↗</Link></div>
      <dl className="account-data">
        <div><dt>Location</dt><dd>{[preferences.district,preferences.state].filter(Boolean).join(", ")||"Not provided"}</dd></div>
        <div><dt>Education</dt><dd>{preferences.education||"Not provided"}</dd></div>
        <div><dt>Current situation</dt><dd>{preferences.current_status||"Not provided"}</dd></div>
        <div><dt>Work interests</dt><dd>{preferences.job_interest?.join(", ")||"Not provided"}</dd></div>
        <div><dt>Top priorities</dt><dd>{preferences.top_priorities?.join(", ")||"Not provided"}</dd></div>
        <div><dt>Preferred language</dt><dd>{preferences.preferred_language||"Not provided"}</dd></div>
        <div><dt>Interested sectors</dt><dd>{preferences.job_sectors?.join(", ")||"Not provided"}</dd></div>
        <div><dt>Skills to develop</dt><dd>{preferences.skills_to_learn?.join(", ")||"Not provided"}</dd></div>
        <div><dt>Scholarship alerts</dt><dd>{preferences.interested_in_scholarships===undefined?"Not set":preferences.interested_in_scholarships?"Yes":"No"}</dd></div>
        <div><dt>Government schemes</dt><dd>{preferences.interested_in_government_schemes===undefined?"Not set":preferences.interested_in_government_schemes?"Yes":"No"}</dd></div>
        <div><dt>Bank comparisons</dt><dd>{preferences.interested_in_bank_comparison===undefined?"Not set":preferences.interested_in_bank_comparison?"Yes":"No"}</dd></div>
        <div><dt>Update frequency</dt><dd>{preferences.update_frequency||"Not set"}</dd></div>
        <div><dt>Deadline reminders</dt><dd>{preferences.deadline_reminders===undefined?"Not set":preferences.deadline_reminders?"Enabled":"Disabled"}</dd></div>
        <div><dt>Six-month goal</dt><dd>{preferences.personal_goal||"Not provided"}</dd></div>
      </dl>
      <p className="account-private-note">These answers help HopeNest understand what you want to see. You can update them whenever your goals change.</p>
      <Link className="account-action" href="/onboarding">Update dashboard questions <span>→</span></Link>
    </section>
    <section className="account-profile-card" style={{marginTop:24}}>
      <div className="account-card-heading"><div><span className="account-kicker">PERSONAL ACTIVITY</span><h2>Your saved opportunities</h2></div><Link href="/opportunities">Find more ↗</Link></div>
      {savedError?<p role="status">{savedError}</p>:saved.length===0?<p>You haven’t saved any opportunities yet. Browse the catalogue and save listings you want to revisit.</p>:<div className="opportunity-list">{saved.map(item=><article className="opportunity-card" key={item.id}><div className="opportunity-meta"><span>{item.category}</span><span>Saved by you</span></div><h2>{item.title}</h2><p>{item.source_name}</p><a href={item.source_url} target="_blank" rel="noreferrer">Visit official source ↗</a></article>)}</div>}
    </section>
    <footer className="account-footer"><span>HopeNest AI 2.0</span><span>People first. Progress at your pace.</span></footer>
  </main>;
}
