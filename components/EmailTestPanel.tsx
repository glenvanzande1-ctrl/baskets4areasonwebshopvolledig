"use client";
import {useState,useRef} from "react";
import {Mail,ShieldCheck,CheckCircle2,Send,ReceiptText} from "lucide-react";
import {emailTestTypes,type EmailTestType} from "@/lib/email-test-types";

export default function EmailTestPanel({email,configured,fixedRecipient}:{email:string;configured:boolean;fixedRecipient:string|null}){
 const [active,setActive]=useState(false),[address,setAddress]=useState(email),[type,setType]=useState<EmailTestType>("receipt");
 const [busy,setBusy]=useState(false),[feedback,setFeedback]=useState<{ok:boolean;message:string;detail?:string}|null>(null);
 const pending=useRef(false);
 const retry=useRef<{signature:string;key:string}|null>(null);
 async function send(e:React.FormEvent){
  e.preventDefault();if(!active||pending.current)return;
  pending.current=true;setBusy(true);setFeedback(null);
  const signature=JSON.stringify([type,address.trim()]);
  const key=retry.current?.signature===signature?retry.current.key:crypto.randomUUID();
  retry.current={signature,key};
  try{
   const r=await fetch("/api/admin/email-tests",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,email:address.trim(),requestKey:key,test:true})});
   const data=await r.json().catch(()=>null);
   if(!r.ok||!data?.ok)throw new Error(data?.error||"Testmail niet bevestigd.");
   retry.current=null;setFeedback({ok:true,message:"Testmail geaccepteerd door Resend.",detail:"Naar "+data.recipient+" · Referentie: "+data.id});
  }catch(e){setFeedback({ok:false,message:e instanceof Error?e.message:"Testmail niet bevestigd."});}
  finally{pending.current=false;setBusy(false);}
 }
 return <main className="aw-dashboard mailtest-page">
  <div className="aw-dash-heading"><div><h1>E-mailtestmodus</h1><p>Test de e-mails van je webshop en kassa met fictieve gegevens.</p></div></div>
  <section className="aw-surface mailtest-settings">
   <div className="mailtest-toggle-row"><div className="mailtest-toggle-copy"><ShieldCheck size={26}/><div><h2>Veilige testsessie</h2><p>{active?"Actief in dit scherm. Je echte webshop blijft online.":"Schakel in om testmails te versturen."}</p></div></div><button type="button" className={"mailtest-switch"+(active?" is-on":"")} role="switch" aria-label="E-mailtestmodus" aria-checked={active} disabled={busy} onClick={()=>{setActive(!active);setFeedback(null);}}><span/></button></div>
   <div className="mailtest-status-row"><span><span className="aw-status green">Live webshop ongewijzigd</span></span><span className="aw-status neutral">Geen Billit</span><span className="aw-status neutral">Geen betalingen</span><span className="aw-status neutral">Geen voorraadmutaties</span></div>
  </section>
  <form className="aw-surface mailtest-form" onSubmit={send}>
   <div className="aw-surface-heading"><div><h2>Testmail versturen</h2><p>Er wordt één e-mail naar het onderstaande adres verzonden.</p></div><Mail size={20}/></div>
   {!configured&&<p className="mailtest-feedback error" role="alert">Resend-instellingen ontbreken. Controleer RESEND_API_KEY en EMAIL_FROM.</p>}
   <div className="mailtest-fields"><label htmlFor="testmail-address">E-mailadres ontvanger</label><input id="testmail-address" type="email" autoComplete="email" required maxLength={254} value={address} disabled={!active||busy||!!fixedRecipient} onChange={e=>{setAddress(e.target.value);setFeedback(null);}}/>
    <fieldset disabled={!active||busy}><legend>Kies het soort e-mail</legend><div className="mailtest-types">{emailTestTypes.map(item=><label key={item.id} className={"mailtest-option"+(type===item.id?" selected":"")}><input type="radio" name="mailType" value={item.id} checked={type===item.id} onChange={()=>{setType(item.id);setFeedback(null);}}/><span><strong>{item.label}</strong><small>{item.description}</small></span>{item.id==="receipt"&&<ReceiptText size={17}/>}</label>)}</div></fieldset>
    <div className="mailtest-actions"><button type="submit" className="aw-button aw-button-primary" disabled={!active||!configured||busy||!address.trim()}><Send size={16}/>{busy?"Bezig met verzenden…":"Testmail verzenden"}</button><span>Onderwerp begint met [TEST].</span></div>
    {feedback&&<div className={"mailtest-feedback "+(feedback.ok?"success":"error")} role={feedback.ok?"status":"alert"}>{feedback.ok&&<CheckCircle2 size={18}/>}<div><strong>{feedback.message}</strong>{feedback.detail&&<small>{feedback.detail}</small>}{feedback.ok&&<small>Controleer je inbox en spammap. Acceptatie is geen garantie op aflevering.</small>}</div></div>}
   </div>
  </form>
 </main>
}
