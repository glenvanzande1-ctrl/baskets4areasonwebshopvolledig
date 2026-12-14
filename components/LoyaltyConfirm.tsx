"use client";
import {useState} from "react";
export default function LoyaltyConfirm({token}:{token:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 return <><button className="btn" disabled={busy} onClick={async()=>{setBusy(true);try{const r=await fetch("/api/loyalty/confirm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});const d=await r.json();if(!r.ok)throw new Error(d.error);window.location.replace(d.url)}catch(e){setError(e instanceof Error?e.message:"Probeer opnieuw.");setBusy(false)}}}>{busy?"Bevestigen…":"Mijn kaart openen"}</button>{error&&<p role="alert" className="error">{error}</p>}</>
}
