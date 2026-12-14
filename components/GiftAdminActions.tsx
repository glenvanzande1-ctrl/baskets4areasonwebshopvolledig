"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
export default function GiftAdminActions({id,canResend,canBlock,canUnblock,canRefresh}:{id:string;canResend:boolean;canBlock:boolean;canUnblock:boolean;canRefresh:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[done,setDone]=useState("");const router=useRouter();
 async function run(action:string){
  if(busy)return;if((action==="block"||action==="unblock")&&!window.confirm(action==="block"?"Deze cadeaubon blokkeren?":"Deze cadeaubon opnieuw activeren?"))return;
  setBusy(true);setError("");setDone("");
  try{const r=await fetch(`/api/admin/gift-cards/${id}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action})});const d=await r.json();if(!r.ok)throw new Error(d.error);setDone("Uitgevoerd.");router.refresh();}catch(e){setError(e instanceof Error?e.message:"Actie mislukt.");}finally{setBusy(false);}
 }
 return <><div className="gift-admin-actions">{canResend&&<button className="btn secondary" disabled={busy} onClick={()=>run("resend")}>Mail opnieuw sturen</button>}{canBlock&&<button className="btn secondary" disabled={busy} onClick={()=>run("block")}>Blokkeren</button>}{canUnblock&&<button className="btn secondary" disabled={busy} onClick={()=>run("unblock")}>Deblokkeren</button>}{canRefresh&&<button className="btn secondary" disabled={busy} onClick={()=>run("refresh")}>Mollie-status controleren</button>}</div>{error&&<p role="alert" className="error">{error}</p>}{done&&<p className="muted">{done}</p>}</>;
}
