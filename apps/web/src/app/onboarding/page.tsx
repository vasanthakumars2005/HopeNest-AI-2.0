"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

const API = "/api/v1";
type Profile = {
  age?: number; district?: string; state?: string; preferred_language?: string; education?: string;
  current_status?: string; job_interest?: string[]; job_sectors?: string[]; skills?: string[];
  willing_to_relocate?: boolean; interested_in_scholarships?: boolean; interested_in_courses?: boolean;
  skills_to_learn?: string[]; interested_in_government_schemes?: boolean; interested_in_bank_comparison?: boolean;
  interested_in_financial_literacy?: boolean; top_priorities?: string[]; update_frequency?: string;
  deadline_reminders?: boolean; personal_goal?: string;
};
const sections = ["About you","Career goals","Learning","Financial interests","Dashboard preferences"];
const jobTypes = ["All opportunities","Government jobs","Private jobs","Internships","Part-time work","Remote work"];
const sectors = ["IT & technology","Banking & finance","Business & finance","Healthcare","Teaching","Engineering","Government services","Retail & sales","Manufacturing","Other"];
const skillOptions = ["Communication","Computer basics","Programming","Data entry","Accounting","Business and finance","Design","Languages","Customer service","Leadership"];
const learningOptions = ["Computer skills","Programming","English communication","Digital marketing","Accounting","Interview preparation","Entrepreneurship"];
const priorities = ["Find a job","Get a job","Continue education","Get a scholarship","Learn new skills","Find government schemes","Improve financial knowledge"];

function ToggleList({title,options,value,onChange,limit}:{title:string;options:string[];value:string[];onChange:(next:string[])=>void;limit?:number}) {
  return <fieldset className="onboard-field"><legend>{title}</legend><div className="onboard-check-grid">{options.map(option=><label className="onboard-check" key={option}><input type="checkbox" checked={value.includes(option)} disabled={!value.includes(option)&&limit!==undefined&&value.length>=limit} onChange={e=>onChange(e.target.checked?[...value,option]:value.filter(v=>v!==option))}/><span>{option}</span></label>)}</div></fieldset>;
}

export default function OnboardingPage() {
  const [section,setSection]=useState(0);
  const [profile,setProfile]=useState<Profile>({job_interest:[],job_sectors:[],skills:[],skills_to_learn:[],top_priorities:[]});
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [name,setName]=useState("");

  useEffect(()=>{
    let active=true;
    fetch(`${API}/auth/me`,{credentials:"include",cache:"no-store"}).then(async r=>{
      if(r.status===401||r.status===403){window.location.replace("/login?next=%2Fonboarding");return null;}
      if(!r.ok)throw new Error("Could not load your account.");
      return r.json();
    }).then(data=>{if(!active||!data)return;setName(data.display_name||"");setProfile(p=>({...p,...(data.profile_data||{})}));})
      .catch(e=>{if(active)setError(e instanceof Error?e.message:"Unable to load your profile.");})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);

  function update(key:keyof Profile,value:any){setProfile(p=>({...p,[key]:value}));}
  async function save(completed:boolean,skipped:boolean) {
    setBusy(true);setError("");
    try {
      const csrf=document.cookie.split("; ").find(v=>v.startsWith("hn_csrf="))?.split("=").slice(1).join("=");
      const response=await fetch(`${API}/profile/me`,{method:"PATCH",credentials:"include",headers:{"Content-Type":"application/json",...(csrf?{"X-CSRF-Token":decodeURIComponent(csrf)}:{})},body:JSON.stringify({profile_data:profile,onboarding_completed:completed,onboarding_skipped:skipped})});
      const data=await response.json().catch(()=>null);
      if(!response.ok)throw new Error(data?.detail||"Could not save your answers. Please try again.");
      window.location.assign("/account");
    } catch(e) {setError(e instanceof Error?e.message:"Unable to save your answers.");setBusy(false);}
  }
  function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();if(section<sections.length-1){setSection(s=>s+1);return;}void save(true,false);}
  const input=(label:string,key:keyof Profile,type="text",placeholder="")=><label className="onboard-field"><span>{label}</span><input type={type} placeholder={placeholder} value={(profile[key] as string|number|undefined)??""} onChange={e=>update(key,type==="number"?(e.target.value?Number(e.target.value):undefined):e.target.value)}/></label>;
  const yesNo=(label:string,key:keyof Profile)=><label className="onboard-field"><span>{label}</span><select value={profile[key]===undefined?"":String(profile[key])} onChange={e=>update(key,e.target.value===""?undefined:e.target.value==="true")}><option value="">Choose later</option><option value="true">Yes</option><option value="false">No</option></select></label>;

  if(loading)return <main className="onboarding-page"><p>Loading your questionnaire…</p></main>;
  return <main className="onboarding-page">
    <header className="topbar"><Link className="brand" href="/"><span className="brand-mark">H</span><span>HopeNest <span className="brand-light">AI 2.0</span></span></Link><button className="onboard-skip-link" type="button" disabled={busy} onClick={()=>void save(false,true)}>Skip for now</button></header>
    <section className="onboard-wrap">
      <div className="eyebrow"><span className="status-dot"/> PERSONALISE YOUR HOPE NEST</div>
      <h1>Let’s make this<br/><span>space yours{name?", "+name.split(" ")[0]:""}.</span></h1>
      <p className="onboard-intro">A few optional details help us find more relevant opportunities. You can change your answers anytime.</p>
      <div className="onboard-progress"><div className="onboard-progress-label"><span>STEP {section+1} OF {sections.length}</span><span>{Math.round((section+1)/sections.length*100)}%</span></div><div className="onboard-progress-track"><div style={{width:`${(section+1)/sections.length*100}%`}}/></div><div className="onboard-step-names">{sections.map((s,i)=><button type="button" key={s} className={i===section?"active":""} onClick={()=>setSection(i)}>{s}</button>)}</div></div>
      <form className="onboard-card" onSubmit={submit}>
        <div className="onboard-card-heading"><span>SECTION {section+1}</span><h2>{sections[section]}</h2></div>
        {section===0&&<div className="onboard-grid">
          {input("Age","age","number","Your age")}{input("District / city","district","text","e.g. Coimbatore")}{input("State","state","text","e.g. Tamil Nadu")}
          <label className="onboard-field"><span>Preferred language</span><select value={profile.preferred_language||""} onChange={e=>update("preferred_language",e.target.value)}><option value="">Choose later</option>{["Tamil","English","Hindi","Telugu","Malayalam","Kannada","Other"].map(v=><option key={v}>{v}</option>)}</select></label>
          <label className="onboard-field"><span>Highest education</span><select value={profile.education||""} onChange={e=>update("education",e.target.value)}><option value="">Choose later</option>{["Below 10th","10th pass","12th pass","ITI / Diploma","Undergraduate","Graduate","Postgraduate","Other"].map(v=><option key={v}>{v}</option>)}</select></label>
        </div>}
        {section===1&&<div className="onboard-grid">
          <label className="onboard-field"><span>Current situation</span><select value={profile.current_status||""} onChange={e=>update("current_status",e.target.value)}><option value="">Choose later</option>{["Studying","Looking for a job","Looking for a career change","Employed","Self-employed","Taking a break","Other"].map(v=><option key={v}>{v}</option>)}</select></label>
          <ToggleList title="What kind of work interests you?" options={jobTypes} value={profile.job_interest||[]} onChange={v=>update("job_interest",v)}/>
          <ToggleList title="Which sectors interest you?" options={sectors} value={profile.job_sectors||[]} onChange={v=>update("job_sectors",v)}/>
          <ToggleList title="What skills do you already have?" options={skillOptions} value={profile.skills||[]} onChange={v=>update("skills",v)}/>
          {yesNo("Are you willing to relocate for work?","willing_to_relocate")}
        </div>}
        {section===2&&<div className="onboard-grid">
          {yesNo("Would you like scholarship alerts?","interested_in_scholarships")}
          {yesNo("Would you like free skill-development courses?","interested_in_courses")}
          <ToggleList title="What would you like to learn?" options={learningOptions} value={profile.skills_to_learn||[]} onChange={v=>update("skills_to_learn",v)}/>
        </div>}
        {section===3&&<div className="onboard-grid">
          {yesNo("Interested in government assistance schemes?","interested_in_government_schemes")}
          {yesNo("Would you like bank savings and FD comparisons?","interested_in_bank_comparison")}
          {yesNo("Would you like financial literacy resources?","interested_in_financial_literacy")}
        </div>}
        {section===4&&<div className="onboard-grid">
          <ToggleList title="Choose up to three top priorities" options={priorities} value={profile.top_priorities||[]} onChange={v=>update("top_priorities",v)} limit={3}/>
          <label className="onboard-field"><span>How often should we send opportunity updates?</span><select value={profile.update_frequency||""} onChange={e=>update("update_frequency",e.target.value)}><option value="">Choose later</option>{["As soon as relevant","Daily","Weekly","Monthly","Only when I check"].map(v=><option key={v}>{v}</option>)}</select></label>
          {yesNo("Remind me about application deadlines?","deadline_reminders")}
          <label className="onboard-field onboard-wide"><span>What would you like HopeNest AI to help you achieve?</span><textarea rows={4} maxLength={1000} placeholder="Tell us about your goal (optional)" value={profile.personal_goal||""} onChange={e=>update("personal_goal",e.target.value)}/></label>
        </div>}
        {error&&<p className="form-message" role="alert">{error}</p>}
        <div className="onboard-actions"><button type="button" className="onboard-back" disabled={section===0||busy} onClick={()=>setSection(s=>s-1)}>Back</button><button type="submit" className="onboard-next" disabled={busy}>{busy?"Saving…":section===sections.length-1?"Save my answers":"Continue →"}</button></div>
      </form>
      <p className="onboard-privacy">Your answers are private to your HopeNest account. Skip any question you don’t want to answer.</p>
    </section>
  </main>;
}
