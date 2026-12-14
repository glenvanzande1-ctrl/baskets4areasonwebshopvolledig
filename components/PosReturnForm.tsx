"use client";
import { useState } from "react";

type Item={id:string;canRestock:boolean;productName:string;variantLabel:string;quantity:number;returned:number;unitPrice:number;};
export default function PosReturnForm({saleId,saleNumber,items}:{saleId:string;saleNumber:string;items:Item[]}){
  const [qty,setQty]=useState<Record<string,number>>({});
  const [restock,setRestock]=useState<Record<string,boolean>>(Object.fromEntries(items.map(i=>[i.id,i.canRestock])));
  const [note,setNote]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [done,setDone]=useState("");
  async function submit(){
    const selected=items.flatMap(i=>{const q=qty[i.id]||0;return q>0?[{saleItemId:i.id,quantity:q,restock:i.canRestock&&restock[i.id]!==false}]:[]});
    if(!selected.length){setError("Selecteer minstens één retourartikel.");return;}
    setBusy(true);setError("");
    const r=await fetch("/api/pos/returns",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({saleId,items:selected,note})});
    const d=await r.json();setBusy(false);if(!r.ok){setError(d.error||"Retour mislukt.");return;}setDone(`${d.returnNumber}. Terug op cadeaubon: € ${((d.giftRefundCents??0)/100).toFixed(2)}. Overig terug te betalen: € ${((d.otherRefundCents??0)/100).toFixed(2)}.`);
  }
  return <div className="return-form"><h2>Retour voor {saleNumber}</h2>{items.map(i=>{const max=i.quantity-i.returned;return <div className="return-line" key={i.id}><div><strong>{i.productName}</strong><small>{i.variantLabel} · verkocht {i.quantity} · reeds retour {i.returned}</small></div><label>Aantal<input className="input" type="number" min="0" max={max} value={qty[i.id]||0} onChange={e=>setQty({...qty,[i.id]:Math.min(max,Math.max(0,Number(e.target.value)))})}/></label><label className="check"><input type="checkbox" disabled={!i.canRestock} checked={i.canRestock&&restock[i.id]!==false} onChange={e=>setRestock({...restock,[i.id]:e.target.checked})}/>{i.canRestock?"Terug in voorraad":"Geen voorraadartikel"}</label></div>})}
    <label>Opmerking<input className="input" value={note} onChange={e=>setNote(e.target.value)} placeholder="Optioneel"/></label>{error&&<p className="error">{error}</p>}{done&&<><p className="success-box">Retour verwerkt: {done}</p><a className="link" href="/pos/retour">Nieuwe retour</a></>}<button className="btn" type="button" disabled={busy||!!done} onClick={submit}>{busy?"Bezig…":"Retour verwerken"}</button></div>;
}
