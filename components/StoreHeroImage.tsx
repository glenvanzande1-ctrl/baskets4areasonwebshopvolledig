"use client";
import {useState} from "react";
import {Gift} from "lucide-react";

export default function StoreHeroImage({fallback}:{fallback?:string|null}){
 const [step,setStep]=useState(0);
 const src=step===0?"/storefront-hero.png":step===1?fallback:null;
 return src?<img src={src} alt="Sfeerbeeld van geschenken bij Baskets4areason" fetchPriority="high" onError={()=>setStep(s=>s+1)}/>:<div className="boutique-hero-fallback"><Gift size={74} strokeWidth={.9}/><span>Baskets4areason</span></div>;
}
