"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Printer, X } from "lucide-react";

type Mode="choose"|"email"|"sent";
export default function ReceiptDelivery({saleNumber,total,autoChoose,canEmail}:{
  saleNumber:string;total:string;autoChoose:boolean;canEmail:boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [mode,setMode]=useState<Mode>("choose");
  const [email,setEmail]=useState("");
  const [sentTo,setSentTo]=useState("");
  const [error,setError]=useState("");
  const [sending,setSending]=useState(false);
  const sendLock=useRef(false);
  const attempt=useRef<{email:string;key:string}|null>(null);
  const initial=useRef(false);

  function show(next:Mode){
    setMode(next);setError("");
    if(!dialog.current?.open)dialog.current?.showModal();
  }
  useEffect(()=>{
    if(!autoChoose||initial.current)return;
    initial.current=true;
    // A historic ?print=1 link also opens the choice; no automatic printing.
    const url=new URL(window.location.href);
    url.searchParams.delete("ticket");url.searchParams.delete("print");
    window.history.replaceState(window.history.state,"",url.pathname+url.search+url.hash);
    show("choose");
  },[autoChoose]);
  function close(){
    if(sendLock.current)return;
    dialog.current?.close();setError("");
  }
  function print(){
    if(sendLock.current)return;
    dialog.current?.close();
    window.print();
  }
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(sendLock.current||!canEmail)return;
    const target=email.trim();
    if(!target){setError("Vul het e-mailadres van de klant in.");return;}
    if(attempt.current?.email!==target)attempt.current={email:target,key:crypto.randomUUID()};
    sendLock.current=true;setSending(true);setError("");
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),25000);
    try{
      const response=await fetch("/api/pos/receipt/"+encodeURIComponent(saleNumber)+"/email",{
        method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,
        body:JSON.stringify({email:target,requestKey:attempt.current.key}),
      });
      const data=await response.json().catch(()=>null);
      if(!response.ok||data?.ok!==true)throw new Error(data?.error||"Verzending niet bevestigd. Probeer opnieuw.");
      setSentTo(target);setMode("sent");setEmail("");attempt.current=null;
    }catch(e){setError(controller.signal.aborted?"Verzending niet bevestigd. Probeer dezelfde aanvraag opnieuw.":e instanceof Error?e.message:"Verzending niet bevestigd. Probeer opnieuw.");}
    finally{clearTimeout(timer);sendLock.current=false;setSending(false);}
  }
  return <div className="receipt-delivery-controls no-print">
    <div className="receipt-actions">
      <a className="btn secondary" href="/pos">Nieuwe verkoop</a>
      <button type="button" className="btn secondary" onClick={print}><Printer size={18} aria-hidden="true"/> Afdrukken</button>
      {canEmail&&<button type="button" className="btn" onClick={()=>show("email")}><Mail size={18} aria-hidden="true"/> E-mail</button>}
    </div>
    <dialog ref={dialog} className="receipt-delivery-dialog no-print" aria-labelledby="receipt-delivery-title" onCancel={e=>{e.preventDefault();close();}}>
      <div className="receipt-delivery-head">
        <h2 id="receipt-delivery-title">Kassaticket</h2>
        <button type="button" className="receipt-delivery-close" onClick={close} disabled={sending} aria-label="Sluiten"><X size={21}/></button>
      </div>
      {mode==="choose"&&<>
        <div className="receipt-delivery-total"><span>{saleNumber}</span><strong>{total}</strong></div>
        <p>Hoe wil de klant zijn kassaticket ontvangen?</p>
        <div className="receipt-delivery-choices">
          <button type="button" onClick={print} className="receipt-delivery-choice"><Printer size={29} aria-hidden="true"/><strong>Afdrukken</strong><small>Papieren kassaticket</small></button>
          {canEmail&&<button type="button" onClick={()=>show("email")} className="receipt-delivery-choice"><Mail size={29} aria-hidden="true"/><strong>E-mail</strong><small>PDF als bijlage</small></button>}
        </div>
        <a className="receipt-delivery-skip" href="/pos">Geen ticket · Nieuwe verkoop</a>
      </>}
      {mode==="email"&&<form className="receipt-delivery-form" onSubmit={send}>
        <p>Vul het e-mailadres van de klant in. Het kassaticket wordt als PDF-bijlage verstuurd.</p>
        <label htmlFor="receipt-recipient">E-mailadres</label>
        <input id="receipt-recipient" className="input" type="email" inputMode="email" autoComplete="off" autoCapitalize="none" spellCheck={false} required maxLength={254} placeholder="naam@voorbeeld.be" value={email} disabled={sending} onChange={e=>{setEmail(e.target.value);setError("");}}/>
        {error&&<p role="alert" className="error">{error}</p>}
        <button className="btn receipt-delivery-send" type="submit" disabled={sending||!email.trim()}><Mail size={18} aria-hidden="true"/>{sending?"Versturen…":"Kassaticket versturen"}</button>
        <button className="btn secondary" type="button" disabled={sending} onClick={()=>show("choose")}>Terug</button>
      </form>}
      {mode==="sent"&&<div className="receipt-delivery-success" role="status">
        <CheckCircle2 size={40} aria-hidden="true"/>
        <h3>Kassaticket verstuurd</h3>
        <p>De e-mail met PDF-ticket is aangeboden voor bezorging aan <strong>{sentTo}</strong>.</p>
        <a className="btn" href="/pos">Nieuwe verkoop</a>
        <button type="button" className="btn secondary" onClick={close}>Sluiten</button>
      </div>}
    </dialog>
  </div>;
}
