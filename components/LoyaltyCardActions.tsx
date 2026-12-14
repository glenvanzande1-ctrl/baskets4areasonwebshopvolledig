"use client";
import {useState} from "react";
export default function LoyaltyCardActions({token,google,linked,canLink,loggedIn}:{token:string;google:boolean;linked:boolean;canLink:boolean;loggedIn:boolean}){
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState(""),[done,setDone]=useState(linked);
 async function action(kind:"wallet"|"link"){setBusy(true);setMsg("");try{const r=await fetch("/api/loyalty/"+kind,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});const d=await r.json();if(!r.ok)throw new Error(d.error);if(kind==="wallet"){window.location.assign(d.url)}else{setDone(true);setMsg("Kaart gekoppeld. Je spaart nu ook bij online bestellingen.")}}catch(e){setMsg(e instanceof Error?e.message:"Probeer later opnieuw.")}finally{setBusy(false)}}
 return <div className="loyalty-actions">{google?<button className="btn" disabled={busy} onClick={()=>action("wallet")}>Toevoegen aan Google Wallet</button>:<p className="muted small">Google Wallet is nog niet geactiveerd. Je webkaart werkt gewoon.</p>}
 <button type="button" className="btn secondary" onClick={async()=>{try{if(navigator.share){await navigator.share({title:"Mijn klantenkaart",url:location.href});return}await navigator.clipboard.writeText(location.href);setMsg("Persoonlijke kaartlink gekopieerd. Bewaar deze privé.")}catch{setMsg("Bewaar deze pagina als bladwijzer in je browser.")}}}>Kaartlink bewaren / delen</button>
 <p className="muted small">Op iPhone: open in Safari, kies Deel → Zet op beginscherm. Op Android: open in Chrome, kies ⋮ → Toevoegen aan startscherm. Bewaar de persoonlijke link privé.</p>
 {done?<p className="loyalty-success">Gekoppeld aan je webshopaccount.</p>:canLink?<button className="btn secondary" disabled={busy} onClick={()=>action("link")}>Koppelen aan mijn webshopaccount</button>:!loggedIn?<a className="btn secondary" href={"/account/login?next="+encodeURIComponent("/klantenkaart/"+token)}>Log in om online punten te sparen</a>:<p className="muted small">Log in met hetzelfde e-mailadres om je kaart te koppelen.</p>}
 {msg&&<p role="status">{msg}</p>}</div>
}
