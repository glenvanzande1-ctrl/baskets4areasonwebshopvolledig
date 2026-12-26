"use client";
import {useState} from "react";

export default function StoreHeroImage({fallback}:{fallback?:string|null}){
 const [step,setStep]=useState(0);
 const src=step===0?"/luxury-gifting-hero.webp":step===1?"/storefront-hero.png":step===2?fallback:null;
 return src?<img src={src} alt="Sfeerbeeld van een feestelijk samengesteld geschenk" fetchPriority="high" onError={()=>setStep(s=>s+1)}/>:null;
}
