"use client";
import {useEffect,useRef} from "react";
import {newsletterPromoActive} from "@/lib/newsletter-promotion";
import {NewsletterForm} from "./NewsletterSignup";
const key="b4a-newsletter-jan2027";
export default function NewsletterPopup(){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{
  if(!newsletterPromoActive()||!(/^\/$|^\/producten(?:\/|$)|^\/product\//.test(window.location.pathname)))return;
  try{if(sessionStorage.getItem(key)||localStorage.getItem(key+"-signed"))return;}catch{}
  const timer=window.setTimeout(()=>{if(dialog.current&&!dialog.current.open)dialog.current.showModal();},800);
  return ()=>window.clearTimeout(timer);
 },[]);
 function remember(){try{sessionStorage.setItem(key,"1");}catch{}}
 function close(){remember();dialog.current?.close();}
 return <dialog ref={dialog} className="nl-promo-dialog" aria-labelledby="newsletter-promo-title" onClose={remember} onClick={e=>{if(e.target===e.currentTarget)close();}}>
 <div className="nl-promo-panel">
  <button type="button" className="nl-promo-close" aria-label="Sluiten" onClick={close}>×</button>
  <div className="nl-promo-offer">10<span>%</span></div>
  <h2 id="newsletter-promo-title">Een cadeau voor jou</h2>
  <p>Schrijf je nu in voor onze nieuwsbrief en ontvang een eenmalige kortingscode van <strong>10% op je winkelmand</strong>, online of in onze winkel.</p>
  <p className="nl-promo-validity">Geldig tot en met 30 januari 2027.</p>
  <NewsletterForm promo onSuccess={()=>{remember();try{localStorage.setItem(key+"-signed","1");}catch{}}}/>
  <button type="button" className="nl-promo-skip" onClick={close}>Verder winkelen</button>
 </div>
 </dialog>;
}
