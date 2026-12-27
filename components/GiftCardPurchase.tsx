"use client";
import {useRef,useState} from "react";
import {formatGiftCents,parseGiftAmount} from "@/lib/gift-card-rules";

export default function GiftCardPurchase({source,email=""}:{source:"POS"|"ONLINE";email?:string}){
 const [amount,setAmount]=useState(""),[recipientEmail,setEmail]=useState(email),[recipientName,setName]=useState("");
 const [method,setMethod]=useState<"CARD"|"CASH">("CARD"),[confirmed,setConfirmed]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[done,setDone]=useState<{emailSent:boolean}|null>(null);
 const key=useRef<string|null>(null),attempted=useRef(false),lock=useRef(false);
 const cents=parseGiftAmount(amount);
 function change(fn:()=>void){if(lock.current)return;if(attempted.current){setError("Start een nieuwe aankoop als je de gegevens wilt veranderen.");return;}fn();}
 async function submit(e:React.FormEvent){e.preventDefault();if(!cents||lock.current||source==="POS"&&!confirmed)return;
  lock.current=true;setBusy(true);setError("");key.current??=crypto.randomUUID();attempted.current=true;
  try{
   const r=await fetch("/api/gift-cards/purchase",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({requestKey:key.current,source,amountCents:cents,recipientEmail,recipientName,...(source==="POS"?{paymentMethod:method,paymentConfirmed:confirmed}:{})})});
   const d=await r.json();if(!r.ok)throw new Error(d.error);
   if(source==="ONLINE"){window.location.assign(d.checkoutUrl);return;}
   setDone({emailSent:d.emailSent});
  }catch(e){setError(e instanceof Error?e.message:"Aankoop mislukt.");}
  finally{lock.current=false;setBusy(false);}
 }
 function reset(){key.current=null;attempted.current=false;setDone(null);setAmount("");setName("");setEmail(email);setConfirmed(false);setError("");}
 if(done)return <div className="gift-form"><h2>Cadeaubon geactiveerd</h2><p className="success-box">De cadeaubon van {formatGiftCents(cents||0)} is betaald en actief.</p><p>{done.emailSent?"De code is per e-mail verstuurd.":"De cadeaubon is actief, maar de e-mail is niet verstuurd. Vraag een beheerder om de mail opnieuw te versturen."}</p><button className="btn" onClick={reset}>Nieuwe cadeaubon</button><a className="link" href="/pos">Terug naar kassa</a></div>;
 return <form className="gift-form" onSubmit={submit}>
  <label>Bedrag naar keuze (€)<input required className="input" inputMode="decimal" placeholder="50,00" value={amount} disabled={busy||attempted.current} onChange={e=>change(()=>{setAmount(e.target.value);setConfirmed(false);})}/></label>
  <small className="muted">Van € 1 tot € 1.000 · één jaar geldig vanaf betaling</small>
  <label>Naam ontvanger (optioneel)<input className="input" maxLength={120} value={recipientName} disabled={busy||attempted.current} onChange={e=>change(()=>setName(e.target.value))}/></label>
  <label>E-mailadres voor de code<input required className="input" type="email" maxLength={254} value={recipientEmail} disabled={busy||attempted.current} onChange={e=>change(()=>setEmail(e.target.value))}/></label>
  {source==="POS"&&<><div className="gift-tender"><button type="button" className={method==="CARD"?"active":""} disabled={busy||attempted.current} onClick={()=>change(()=>{setMethod("CARD");setConfirmed(false);})}>Kaart</button><button type="button" className={method==="CASH"?"active":""} disabled={busy||attempted.current} onClick={()=>change(()=>{setMethod("CASH");setConfirmed(false);})}>Cash</button></div><label className="radio-row"><input type="checkbox" checked={confirmed} disabled={busy||attempted.current} onChange={e=>setConfirmed(e.target.checked)}/> Ik heb de volledige betaling ontvangen.</label></>}
  {source==="ONLINE"&&<p className="muted small">Lees vóór je bestelt de <a className="link" href="/algemene-voorwaarden" target="_blank" rel="noopener noreferrer">algemene voorwaarden</a>, het <a className="link" href="/terugbetalingsbeleid" target="_blank" rel="noopener noreferrer">terugbetalingsbeleid</a> en het <a className="link" href="/privacybeleid" target="_blank" rel="noopener noreferrer">privacybeleid</a>.</p>}
  <button className="btn gift-primary" disabled={busy||!cents||source==="POS"&&!confirmed}>{busy?"Verwerken…":source==="POS"?"Activeren en mailen":"Bestellen en betalen via Mollie"}{cents?" · "+formatGiftCents(cents):""}</button>
  {error&&<p className="error" role="alert">{error}</p>}
  {attempted.current&&!busy&&error&&<p className="muted">Probeer dezelfde aanvraag opnieuw. Start niet opnieuw wanneer je al betaald hebt; controleer eerst bij de beheerder.</p>}
 </form>
}
