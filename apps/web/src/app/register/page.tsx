"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API = "/api/v1";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    if (!/^[0-9]{6}$/.test(pin)) { setError("Enter exactly six digits for your PIN."); setBusy(false); return; }
    if (pin !== confirmPin) { setError("Your PIN entries do not match."); setBusy(false); return; }
    try {
      const trimmedContact = contact.trim();
      const response = await fetch(`${API}/auth/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: name.trim(), ...(trimmedContact.includes("@") ? { email: trimmedContact } : { phone: trimmedContact }), pin }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.detail ?? "Registration failed. Please try again.");
      if (!result) throw new Error("The server returned an unreadable response. Please try again.");
      window.location.assign("/onboarding");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="hn-create-page">
      <div className="hn-create-shell">
        <section className="hn-create-story">
          <Link href="/" className="hn-create-brand"><span className="hn-create-brand-icon">⌂</span><b>HopeNest</b></Link>
          <div className="hn-create-copy">
            <div className="hn-create-eyebrow">A CALMER PLACE TO MOVE FORWARD</div>
            <h1>Your next chapter<br />starts here.</h1>
            <p>Explore opportunities, plan with confidence, and keep your important steps together in one welcoming space.</p>
          </div>
          <div className="hn-create-illustration" aria-hidden="true">
            <div className="hn-create-orbit hn-orbit-one" /><div className="hn-create-orbit hn-orbit-two" />
            <div className="hn-create-home"><span>⌂</span></div>
            <div className="hn-create-spark hn-spark-one">✦</div><div className="hn-create-spark hn-spark-two">✧</div>
          </div>
          <div className="hn-create-story-foot"><span>HOPE NEST / YOUR SPACE TO GROW</span><span>EST. 2026</span></div>
        </section>

        <section className="hn-create-panel">
          <div className="hn-create-form-wrap">
            <h2>Create your HopeNest<br />account</h2>
            <p className="hn-create-intro">Enter your name and details to create your HopeNest account.</p>
            <div className="hn-create-tabs"><Link href="/login">Sign in</Link><span aria-current="page">Create account</span></div>
            <form onSubmit={submit} className="hn-create-form">
              <label htmlFor="display-name">Your name</label>
              <input id="display-name" type="text" autoComplete="name" placeholder="Enter your name" value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={80} required />
              <label htmlFor="register-contact">Email address or phone number</label>
              <input id="register-contact" type="text" autoComplete="username" placeholder="Enter your email or phone number" value={contact} onChange={event => setContact(event.target.value)} required />
              <label htmlFor="register-pin">6-digit PIN</label>
              <div className="hn-create-password"><input id="register-pin" type={showPin ? "text" : "password"} inputMode="numeric" autoComplete="new-password" placeholder="Enter six digits" value={pin} onChange={event => setPin(event.target.value.replace(/\\D/g, "").slice(0, 6))} minLength={6} maxLength={6} pattern="[0-9]{6}" required /><button type="button" onClick={() => setShowPin(value => !value)}>{showPin ? "Hide" : "Show"}</button></div>
              <small className="hn-create-help">Create a six-digit PIN for your HopeNest account.</small>
              <label htmlFor="confirm-pin">Confirm 6-digit PIN</label>
              <div className="hn-create-password"><input id="confirm-pin" type={showConfirmPin ? "text" : "password"} inputMode="numeric" autoComplete="new-password" placeholder="Enter the same six digits again" value={confirmPin} onChange={event => setConfirmPin(event.target.value.replace(/\\D/g, "").slice(0, 6))} minLength={6} maxLength={6} pattern="[0-9]{6}" required /><button type="button" onClick={() => setShowConfirmPin(value => !value)}>{showConfirmPin ? "Hide" : "Show"}</button></div>
              <small className="hn-create-help">Enter the same six digits again.</small>
              {error && <p className="hn-create-error" role="alert">{error}</p>}
              <button className="hn-create-submit" type="submit" disabled={busy}>{busy ? "Creating your account…" : "Create account"} <span>→</span></button>
            </form>
            <p className="hn-create-privacy">Your PIN is securely hashed and your account details are private.</p>
            <p className="hn-create-existing">Already have an account? <Link href="/login">Sign in</Link></p>
          </div>
          <div className="hn-create-footer"><span>© 2026 HopeNest AI 2.0</span><span>Secure access</span></div>
        </section>
      </div>
      <style jsx global>{`
        .hn-create-page{min-height:100vh;padding:28px 5%;display:grid;place-items:center;background:#f3f6fa;color:#263b55;font-family:'DM Sans',sans-serif}
        .hn-create-shell{width:min(100%,1040px);min-height:680px;display:grid;grid-template-columns:1.03fr .97fr;overflow:hidden;border:1px solid #dce5ef;border-radius:24px;background:#fff;box-shadow:0 20px 60px rgba(38,65,95,.09)}
        .hn-create-story{position:relative;display:flex;flex-direction:column;min-height:680px;padding:48px;background:linear-gradient(145deg,#e5f1ff 0%,#d6e9fc 58%,#c9e1fa 100%);overflow:hidden}
        .hn-create-brand{display:inline-flex;align-items:center;gap:12px;color:#203c5b;font:800 18px 'Manrope',sans-serif}
        .hn-create-brand-icon{display:grid;place-items:center;width:43px;height:43px;border-radius:14px;background:#3477b4;color:white;font-size:25px;box-shadow:0 7px 17px #3477b433}
        .hn-create-copy{position:relative;z-index:2;margin-top:auto;margin-bottom:30px}
        .hn-create-eyebrow{color:#5e7894;font-size:10px;font-weight:800;letter-spacing:2px}
        .hn-create-copy h1{margin:17px 0 17px;color:#1e3652;font:800 clamp(38px,4vw,54px)/1.08 'Manrope',sans-serif;letter-spacing:-2.8px}
        .hn-create-copy p{max-width:390px;margin:0;color:#607b96;font-size:14px;line-height:1.9}
        .hn-create-illustration{position:relative;height:170px;display:grid;place-items:center;margin:0 0 14px;border:1px solid #ffffffb8;border-radius:22px;background:linear-gradient(135deg,#ffffffa8,#f8fbff80);overflow:hidden}
        .hn-create-orbit{position:absolute;width:240px;height:240px;border:1px solid #aac7e4a6;border-radius:50%}
        .hn-orbit-one{width:280px;height:120px;transform:rotate(25deg)}.hn-orbit-two{width:190px;height:250px;transform:rotate(-24deg)}
        .hn-create-home{z-index:1;display:grid;place-items:center;width:76px;height:76px;border-radius:23px;background:#f8fbff;color:#3e80b8;box-shadow:0 12px 28px #4e7fa51f;font-size:43px}
        .hn-create-spark{position:absolute;color:#8eafd0;font-size:22px}.hn-spark-one{top:27px;left:22%}.hn-spark-two{right:19%;bottom:26px}
        .hn-create-story-foot{display:flex;justify-content:space-between;gap:12px;color:#7893ad;font-size:8px;font-weight:700;letter-spacing:1.1px}
        .hn-create-panel{display:flex;flex-direction:column;justify-content:space-between;min-width:0;background:#fff}
        .hn-create-form-wrap{width:min(100%,430px);margin:auto;padding:48px 42px 30px}
        .hn-create-form-wrap h2{margin:0 0 9px;color:#203750;font:800 27px/1.28 'Manrope',sans-serif;letter-spacing:-1px}
        .hn-create-intro{margin:0;color:#8290a0;font-size:12px;line-height:1.7}
        .hn-create-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:28px 0 25px;padding:4px;border-radius:10px;background:#f0f5fa}
        .hn-create-tabs a,.hn-create-tabs span{display:grid;place-items:center;min-height:40px;border-radius:8px;color:#71839a;font-size:11px;font-weight:700}
        .hn-create-tabs span{border:1px solid #d4e0ec;background:#fff;color:#315d85;box-shadow:0 2px 6px #2c50750c}
        .hn-create-form{display:flex;flex-direction:column}
        .hn-create-form label{margin:0 0 8px;color:#344b63;font-size:11px;font-weight:700}
        .hn-create-form input{width:100%;height:49px;margin:0 0 18px;padding:0 14px;border:1px solid #dce5ed;border-radius:11px;outline:none;background:#fcfdff;color:#263b55;font:12px 'DM Sans',sans-serif;transition:border-color .2s,box-shadow .2s}
        .hn-create-form input::placeholder{color:#a1adba}.hn-create-form input:focus{border-color:#7ea4c9;box-shadow:0 0 0 3px #eaf2fa}
        .hn-create-password{position:relative}.hn-create-password input{padding-right:62px}
        .hn-create-password button{position:absolute;right:12px;top:0;height:49px;border:0;background:transparent;color:#54799d;font-size:10px;font-weight:700;cursor:pointer}
        .hn-create-help{margin:-11px 0 17px;color:#91a0af;font-size:9px}
        .hn-create-error{margin:0 0 13px;color:#b44848;font-size:11px;line-height:1.5}
        .hn-create-submit{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:49px;margin-top:3px;padding:0 17px;border:0;border-radius:9px;background:#356c9c;color:#fff;font:700 12px 'DM Sans',sans-serif;cursor:pointer;box-shadow:0 7px 16px #356c9c25;transition:background .2s}
        .hn-create-submit:hover{background:#2b5b86}.hn-create-submit:disabled{opacity:.65;cursor:wait}
        .hn-create-submit span{font-size:17px}
        .hn-create-privacy{margin:17px 0 0;color:#9aa6b3;font-size:9px;line-height:1.6;text-align:center}
        .hn-create-existing{margin:18px 0 0;color:#8b98a6;font-size:10px;text-align:center}.hn-create-existing a{color:#426e97;font-weight:700}
        .hn-create-footer{display:flex;justify-content:space-between;gap:12px;padding:20px 42px;border-top:1px solid #edf1f5;color:#9aa6b2;font-size:9px}
        @media(max-width:760px){.hn-create-page{padding:0;background:#fff}.hn-create-shell{grid-template-columns:1fr;border:0;border-radius:0;box-shadow:none}.hn-create-story{min-height:300px;padding:26px 7% 24px}.hn-create-copy{margin:35px 0 22px}.hn-create-copy h1{font-size:39px}.hn-create-copy p{font-size:12px}.hn-create-illustration{height:105px;margin-bottom:12px}.hn-create-story-foot{font-size:7px}.hn-create-form-wrap{padding:34px 7% 28px}.hn-create-footer{padding:17px 7%}}
        @media(max-width:420px){.hn-create-story{min-height:280px}.hn-create-copy h1{font-size:34px}.hn-create-form-wrap h2{font-size:24px}}
      `}</style>
    </main>
  );
}
