"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import type { IScannerControls } from "@zxing/browser";

import { makeReader, isScannedBarcode } from "@/lib/barcode-reader";

function cameraError(e: unknown) {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Geen cameratoegang. Sta de camera toe in je browserinstellingen of scan een foto.";
  if (name === "NotFoundError") return "Geen camera gevonden. Scan een foto of vul de barcode handmatig in.";
  if (name === "NotReadableError") return "De camera is niet beschikbaar. Sluit andere camera-apps en probeer opnieuw.";
  return "De camera kon niet starten. Probeer opnieuw of scan een foto.";
}

function BarcodeScanner({onRead,onClose}: {onRead:(code:string)=>void; onClose:()=>void}) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream|null>(null);
  const controls = useRef<IScannerControls|null>(null);
  const generation = useRef(0);
  const [status,setStatus] = useState("Camera openen…");
  const [mode,setMode] = useState<"opening"|"live"|"idle"|"photo">("opening");
  const callbackRef=useRef({onRead,onClose});
  callbackRef.current={onRead,onClose};

  function stop() {
    generation.current++;
    controls.current?.stop();
    controls.current=null;
    stream.current?.getTracks().forEach(track=>track.stop());
    stream.current=null;
    if(video.current){video.current.pause();video.current.srcObject=null;}
  }
  function finish(code:string) {
    // Keep barcode text exactly as read, including leading zeroes.
    // Reject control characters and oversized values rather than corrupting the form.
    if(!isScannedBarcode(code)){stop();setMode("idle");setStatus("Deze barcode is niet geschikt. Typ de code handmatig of probeer een andere barcode.");return;}
    stop();
    callbackRef.current.onRead(code);
  }
  async function start() {
    stop();
    const current=generation.current;
    setMode("opening");setStatus("Camera openen…");
    if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia){
      setMode("idle");setStatus("Live scannen vereist een beveiligde HTTPS-verbinding. Scan een foto of typ de barcode.");return;
    }
    try {
      // Request only video, never microphone access.
      const camera=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}}});
      if(current!==generation.current){camera.getTracks().forEach(t=>t.stop());return;}
      stream.current=camera;
      const reader=await makeReader();
      if(current!==generation.current || !video.current)return;
      const preview=video.current;
      const resultControls=await reader.decodeFromStream(camera,preview,(result)=>{
        if(current!==generation.current||!result)return;
        finish(result.getText());
      });
      if(current!==generation.current){resultControls.stop();return;}
      controls.current=resultControls;
      setMode("live");setStatus("Houd de barcode scherp en volledig in beeld.");
    } catch(e) {
      if(current!==generation.current)return;
      stop();setMode("idle");setStatus(cameraError(e));
    }
  }
  useEffect(()=>{
    const el=dialog.current;
    el?.showModal();
    void start();
    function hide(){
      if(document.hidden && stream.current){
        stop();setMode("idle");setStatus("Camera gepauzeerd. Tik op Camera opnieuw openen.");
      }
    }
    document.addEventListener("visibilitychange",hide);
    return ()=>{
      document.removeEventListener("visibilitychange",hide);
      stop();
      if(el?.open)el.close();
    };
  },[]);
  async function scanPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file=e.target.files?.[0];
    e.target.value="";
    if(!file)return;
    stop();const current=generation.current;
    setMode("photo");setStatus("Barcode op foto zoeken…");
    const url=URL.createObjectURL(file);
    try {
      const reader=await makeReader();
      if(current!==generation.current)return;
      const result=await reader.decodeFromImageUrl(url);
      if(current!==generation.current)return;
      const code=result.getText();
      if(!isScannedBarcode(code))throw new Error("Ongeldige barcode");
      finish(code);
    } catch {
      if(current===generation.current){setMode("idle");setStatus("Geen leesbare barcode gevonden. Maak een scherpe foto met de volledige barcode in beeld of probeer live te scannen.");}
    } finally {URL.revokeObjectURL(url);}
  }
  return <dialog ref={dialog} className="barcode-dialog" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();stop();onClose();}}>
    <div className="barcode-dialog-head">
      <h2 id={titleId}>Barcode scannen</h2>
      <button className="btn secondary barcode-close" type="button" onClick={()=>{stop();onClose();}} aria-label="Scanner sluiten">Sluiten</button>
    </div>
    <div className="barcode-preview">
      <video ref={video} autoPlay muted playsInline aria-label="Camerabeeld"/>
      {(mode==="live"||mode==="opening")&&<div className="barcode-target" aria-hidden="true"/>}
    </div>
    <p className="barcode-status" role="status">{status}</p>
    <div className="barcode-actions">
      {mode==="idle"&&<button type="button" className="btn" onClick={()=>void start()}>Camera opnieuw openen</button>}
      <label className="btn secondary barcode-photo">
        Scan een foto
        <input type="file" className="visually-hidden" accept="image/*" disabled={mode==="photo"} onClick={()=>{stop();setMode("idle");setStatus("Kies een scherpe foto van de barcode.");}} onChange={scanPhoto}/>
      </label>
    </div>
    <p className="muted small">De barcode wordt op je telefoon gelezen. Camerabeelden worden niet verzonden of opgeslagen.</p>
  </dialog>;
}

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
