"use client";
import { useState, type FormEvent } from "react";
export default function SumupPairing({configured}:{configured:boolean}){
 const [code,setCode]=useState(""),[name,setName]=useState("Baskets4aReason kassa"),[reader,setReader]=useState(""),[pairStatus,setPairStatus]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function pair(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;setBusy(true);setError("");setReader("");
  try{const r=await fetch("/api/admin/sumup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pairingCode:code,name})});const d=await r.json();if(!r.ok)throw new Error(d.error);setReader(d.id);setPairStatus(d.status||"unknown");setCode("");}
  catch(e){setError(e instanceof Error?e.message:"Koppelen mislukt.");}finally{setBusy(false);}
 }
 return <section className="report-box"><h2>Terminal koppelen</h2>
 <ol><li>Verbind je Solo met wifi en log uit op het toestel.</li><li>Open Verbindingen → API → Verbinden. Neem de koppelcode over.</li><li>Vul hier de code in en klik op Koppelen.</li></ol>
 {!configured&&<p className="error">Stel eerst SUMUP_API_KEY en SUMUP_MERCHANT_CODE in op je server.</p>}
 <form className="form-stack" onSubmit={pair}><label>Koppelcode<input className="input" required minLength={8} maxLength={9} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Code van Solo"/></label>
 <label>Naam terminal<input className="input" required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label>
 <button className="btn" disabled={busy||!configured}>{busy?"Koppelen…":"Solo koppelen"}</button></form>
 {error&&<p className="error" role="alert">{error}</p>}
 {reader&&<div className="success-box"><strong>{pairStatus==="paired"?"Terminal gekoppeld":"Koppelaanvraag ontvangen"}</strong>{pairStatus!=="paired"&&<p>Controleer op de Solo of de koppeling is bevestigd; wacht tot de terminal klaar is.</p>}<p>Neem deze waarde over als SUMUP_READER_ID in de serverinstellingen:</p><code style={{overflowWrap:"anywhere"}}>{reader}</code><p>Stel daarna het HTTPS-callbackadres in en schakel de koppeling in.</p></div>}
 </section>;
}
