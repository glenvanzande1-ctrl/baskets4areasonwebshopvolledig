"use client";
import {memo,useMemo} from "react";
import {Printer} from "lucide-react";
import {loyaltyQr} from "@/lib/loyalty-qr";

export default memo(function LoyaltyAdminQr({id,code}:{id:string;code:string}){
 const qr=useMemo(()=>{
  try{return loyaltyQr(code)}catch{return null}
 },[code]);
 if(!qr)return <p className="muted small">Geen geldige QR-code voor deze kaart.</p>;
 return <div style={{display:"flex",alignItems:"center",flexWrap:"wrap",gap:14,margin:"14px 0"}}>
  <a href={"/klantenkaart/afdrukken/"+encodeURIComponent(id)} target="_blank" rel="noopener noreferrer" aria-label={"QR-code "+code+" bekijken"} style={{display:"block",lineHeight:0,flexShrink:0,border:"1px solid #e5d9c8",borderRadius:8,background:"#fff"}}>
   <svg role="img" aria-label={"QR-code klantenkaart "+code} viewBox={`0 0 ${qr.size} ${qr.size}`} width="112" height="112" shapeRendering="crispEdges"><rect width={qr.size} height={qr.size} fill="white"/><path d={qr.path} fill="black"/></svg>
  </a>
  <div style={{display:"grid",gap:8}}>
   <a className="btn secondary" href={"/klantenkaart/afdrukken/"+encodeURIComponent(id)} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",alignItems:"center",justifyContent:"center",gap:8}}><Printer size={18} aria-hidden="true"/> QR-code bekijken / afdrukken</a>
   <small className="muted">Dezelfde QR-code als op de digitale klantenkaart.</small>
  </div>
 </div>
});
