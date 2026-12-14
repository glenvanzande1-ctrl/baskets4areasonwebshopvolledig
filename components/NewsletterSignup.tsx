"use client";
import {useState} from "react";
export default function NewsletterSignup(){
 const [email,setEmail]=useState(""),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false);
 return <section className="newsletter-signup" id="nieuwsbrief"><div><span className="newsletter-kicker">Baskets4areason</span><h2>Een beetje cadeau-inspiratie in je inbox</h2><p>Ontvang nieuwe collecties, originele cadeau-ideeën en speciale acties.</p></div><form onSubmit={async e=>{e.preventDefault();setBusy(true);setMessage("");try{const r=await fetch("/api/newsletter/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,consent,website:new FormData(e.currentTarget).get("website")})});const b=await r.json();if(!r.ok)throw new Error(b.error);setError(false);setMessage("Bedankt! Als je nog niet ingeschreven bent, ontvang je een bevestigingsmail. Controleer ook je spam.");setEmail("");setConsent(false)}catch(e){setError(true);setMessage(e instanceof Error?e.message:"Probeer opnieuw.")}finally{setBusy(false)}}}>
 <div className="newsletter-input-row"><input type="email" aria-label="E-mailadres" placeholder="Jouw e-mailadres" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/><button type="submit" disabled={busy||!consent}>{busy?"Even geduld…":"Inschrijven →"}</button></div>
 <div hidden><input name="website" tabIndex={-1} autoComplete="off"/></div>
 <label className="newsletter-consent"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/> Ik wil de nieuwsbrief en acties ontvangen. Uitschrijven kan op elk moment.</label>
 {message&&<p role={error?"alert":"status"}>{message}</p>}</form></section>
}
