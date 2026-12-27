"use client";
import {useState,useRef} from "react";
import {newsletterPromoActive} from "@/lib/newsletter-promotion";
export function NewsletterForm({promo=false,onSuccess}:{promo?:boolean;onSuccess?:()=>void}){
 const [email,setEmail]=useState(""),[consent,setConsent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(false),[done,setDone]=useState(false);
 const lock=useRef(false);
 return <form onSubmit={async e=>{e.preventDefault();if(lock.current||done)return;lock.current=true;setBusy(true);setMessage("");try{
  const r=await fetch("/api/newsletter/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,consent,website:new FormData(e.currentTarget).get("website")})});
  const b=await r.json();if(!r.ok)throw new Error(b.error);
  setError(false);
  if(b.mailPending){setMessage("Je bent ingeschreven! De kortingsmail is nog niet bevestigd. Controleer je inbox en spam; probeer na 15 minuten opnieuw met hetzelfde adres.");}
  else {setMessage(b.promo?"Bedankt! Je bent ingeschreven. Controleer je inbox en spam voor je eenmalige kortingscode. Heb je eerder al een code ontvangen, dan blijft die gelden.":"Bedankt! Je bent ingeschreven voor de nieuwsbrief.");setDone(true);onSuccess?.();}
 }catch(e){setError(true);setMessage(e instanceof Error?e.message:"Probeer opnieuw.");}finally{setBusy(false);lock.current=false;}}}>
 <div className="newsletter-input-row"><input type="email" aria-label="E-mailadres" placeholder="Jouw e-mailadres" required maxLength={254} autoComplete="email" disabled={busy||done} value={email} onChange={e=>setEmail(e.target.value)}/><button type="submit" disabled={busy||!consent||done}>{busy?"Even geduld…":done?"Ingeschreven":promo?"Ontvang mijn 10% korting":"Inschrijven →"}</button></div>
 <div hidden><input name="website" tabIndex={-1} autoComplete="off"/></div>
 <label className="newsletter-consent"><input type="checkbox" required disabled={busy||done} checked={consent} onChange={e=>setConsent(e.target.checked)}/> Ik wil de nieuwsbrief en acties ontvangen. Uitschrijven kan op elk moment.</label><p className="muted small"><a href="/privacybeleid" target="_blank" rel="noopener noreferrer">Privacybeleid</a></p>
 {message&&<p role={error?"alert":"status"}>{message}</p>}</form>
}
export default function NewsletterSignup(){
 return <section className="newsletter-signup" id="nieuwsbrief"><div><span className="newsletter-kicker">Baskets4areason</span><h2>Een beetje cadeau-inspiratie in je inbox</h2><p>Ontvang nieuwe collecties, originele cadeau-ideeën en speciale acties.</p></div><NewsletterForm promo={newsletterPromoActive()}/></section>;
}
