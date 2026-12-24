"use client";

import { useEffect, useId, useState } from "react";
import BarcodeScanner from "./BarcodeScanner";

type Props = {value:string; onChange:(value:string)=>void; name?:string; disabled?:boolean; optional?:boolean};
export default function BarcodeField({value,onChange,name,disabled,optional}:Props) {
  const id=useId();
  const [open,setOpen]=useState(false);
  const [announcement,setAnnouncement]=useState("");
  useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
  return <div className="barcode-field">
    <label htmlFor={id}>Barcode {optional&&<span className="qp-optional">(optioneel)</span>}</label>
    <div className="barcode-input-row">
      <input id={id} className="input" name={name} value={value} onChange={e=>{onChange(e.target.value);setAnnouncement("");}} disabled={disabled} maxLength={128} placeholder="Scan of typ de barcode" autoComplete="off" autoCapitalize="off" spellCheck={false}/>
      <button className="btn secondary barcode-scan-button" type="button" disabled={disabled} onClick={()=>{setAnnouncement("");setOpen(true);}}><span aria-hidden="true" className="barcode-symbol"/>Scannen</button>
    </div>
    {announcement&&<small role="status" className="barcode-read-status">{announcement}</small>}
    {open&&!disabled&&<BarcodeScanner onRead={code=>{onChange(code);setAnnouncement("Barcode ingevuld. Controleer de code en sla het product op.");setOpen(false);}} onClose={()=>setOpen(false)}/>}
  </div>;
}
