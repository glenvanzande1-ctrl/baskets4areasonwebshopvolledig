"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {emptyBusiness,businessCustomerSchema,type BusinessCustomer} from "@/lib/business-customer";
import BusinessCustomerFields from "./BusinessCustomerFields";
type Profile={firstName:string;lastName:string;email:string;phone:string|null;businessDetails:BusinessCustomer|null};
export default function CustomerProfileForm({profile}:{profile:Profile}){
 const router=useRouter();
 const [details,setDetails]=useState({...profile,phone:profile.phone||""});
 const [business,setBusiness]=useState(!!profile.businessDetails);
 const [billing,setBilling]=useState(profile.businessDetails||emptyBusiness(profile.email));
 const [password,setPassword]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 const [savedEmail,setSavedEmail]=useState(profile.email);
 async function save(e:React.FormEvent){e.preventDefault();if(busy)return;setError("");setMessage("");
  if(business&&!businessCustomerSchema.safeParse(billing).success){setError("Controleer alle facturatiegegevens en het BTW-nummer.");return;}
  setBusy(true);
  try{const r=await fetch("/api/customer/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...details,businessDetails:business?billing:null,currentPassword:password})});const d=await r.json();if(!r.ok)throw new Error(d.error);setSavedEmail(details.email.trim().toLowerCase());setPassword("");setMessage("Je gegevens zijn opgeslagen.");router.refresh();}
  catch(e){setError(e instanceof Error?e.message:"Opslaan mislukt.");}finally{setBusy(false);}
 }
 return <form className="tile" onSubmit={save} style={{display:"grid",gap:12,margin:"20px 0"}}><h2 style={{margin:0}}>Mijn gegevens</h2><div className="form-grid">{(["firstName","lastName","email","phone"] as const).map((k,i)=><label key={k}>{["Voornaam","Achternaam","E-mailadres","Telefoon"][i]}<input className="input" type={k==="email"?"email":k==="phone"?"tel":"text"} required={k!=="phone"} value={details[k]} disabled={busy} onChange={e=>setDetails({...details,[k]:e.target.value})}/></label>)}</div>
 {details.email.trim().toLowerCase()!==savedEmail&&<label>Huidig wachtwoord (voor wijziging e-mailadres)<input className="input" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} disabled={busy}/><small>Het e-mailadres van je bestaande klantenkaart blijft ongewijzigd.</small></label>}
 <label className="radio-row"><input type="checkbox" checked={business} disabled={busy} onChange={e=>setBusiness(e.target.checked)}/> Ik ben een zakelijke klant</label>
 {business&&<BusinessCustomerFields value={billing} onChange={setBilling} disabled={busy}/>}
 <button type="submit" className="btn" disabled={busy}>{busy?"Opslaan…":"Gegevens opslaan"}</button>{message&&<p role="status">{message}</p>}{error&&<p className="error" role="alert">{error}</p>}</form>
}
