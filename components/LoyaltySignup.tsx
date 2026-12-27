"use client";
import {useState} from "react";
export default function LoyaltySignup(){
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[failed,setFailed]=useState(false);
 return <form className="loyalty-form" onSubmit={async e=>{e.preventDefault();setBusy(true);setMsg("");try{const r=await fetch("/api/loyalty/request",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,website:new FormData(e.currentTarget).get("website")})});const d=await r.json();if(!r.ok)throw new Error(d.error);setFailed(false);setMsg("Controleer je inbox en spam. Open de bevestigingslink om je klantenkaart te bewaren. Heb je al een kaart? Je krijgt dezelfde kaart terug.")}catch(e){setFailed(true);setMsg(e instanceof Error?e.message:"Probeer later opnieuw.")}finally{setBusy(false)}}}>
 <label>Naam<input className="input" required maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label>
 <label>E-mailadres<input className="input" type="email" required maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
 <div hidden><input name="website" tabIndex={-1} autoComplete="off"/></div>
 <p className="muted small">Je e-mailadres wordt gebruikt om je klantenkaart terug te vinden en je puntensaldo te beheren. Je wordt niet automatisch ingeschreven voor nieuwsbrieven. <a className="link" href="/privacybeleid" target="_blank" rel="noopener noreferrer">Privacybeleid</a>.</p>
 <button className="btn" disabled={busy}>{busy?"Even geduld…":"Mijn klantenkaart aanvragen"}</button>
 {msg&&<p role={failed?"alert":"status"} className={failed?"error":"loyalty-success"}>{msg}</p>}
 </form>
}
