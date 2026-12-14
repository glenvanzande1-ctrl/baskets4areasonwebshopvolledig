"use client";
import {useRef,useState} from "react";
type Gift={requestKey:string;amountCents:number;recipientEmail:string;recipientName?:string|null};
export default function ResumePayment({checkoutKey,gift}:{checkoutKey?:string;gift?:Gift}){
 const [busy,setBusy]=useState(false),[error,setError]=useState("");const lock=useRef(false);
 async function resume(){
  if(lock.current)return;lock.current=true;setBusy(true);setError("");
  try{
   const r=await fetch(gift?"/api/gift-cards/purchase":"/api/shop/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(gift?{...gift,source:"ONLINE",recipientName:gift.recipientName||undefined}:{checkoutKey,fulfillmentMethod:"PICKUP"})});
   const d=await r.json();if(!r.ok||!d.checkoutUrl)throw new Error(d.error||"Betaling nog niet beschikbaar.");
   window.location.href=d.checkoutUrl;
  }catch(e){setError(e instanceof Error?e.message:"Betaling nog niet beschikbaar.");lock.current=false;setBusy(false);}
 }
 return <><button className="btn secondary" type="button" disabled={busy} onClick={resume}>{busy?"Controleren…":"Bestaande betaling hervatten"}</button>{error&&<p className="error">{error}</p>}</>;
}
