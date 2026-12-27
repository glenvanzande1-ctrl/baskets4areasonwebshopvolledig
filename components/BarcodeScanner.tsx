import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import type { IScannerControls } from "@zxing/browser";

import {scannedDiscountCode} from "@/lib/discount-qr-format";
import { makeReader, isScannedBarcode, scannedLoyaltyCode } from "@/lib/barcode-reader";

function cameraError(e: unknown) {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "Geen cameratoegang. Sta de camera toe in je browserinstellingen of scan een foto.";
  if (name === "NotFoundError") return "Geen camera gevonden. Scan een foto of vul de barcode handmatig in.";
  if (name === "NotReadableError") return "De camera is niet beschikbaar. Sluit andere camera-apps en probeer opnieuw.";
  return "De camera kon niet starten. Probeer opnieuw of scan een foto.";
}

type ScanFeedback = {message:string; ok:boolean};
type Props = {onRead:(code:string)=>void|Promise<ScanFeedback|void>; onClose:()=>void; continuous?:boolean; kind?:"barcode"|"loyalty"|"discount"};

export default function BarcodeScanner({onRead,onClose,continuous=false,kind="barcode"}: Props) {
  const titleId = useId();
  const loyalty=kind==="loyalty",discount=kind==="discount";
  const scanHint=discount?"Houd de volledige QR-code van de kortingsbon in beeld.":loyalty?"Houd de volledige QR-code of barcode van de klantenkaart in beeld.":"Houd de barcode scherp en volledig in beeld.";
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream|null>(null);
  const controls = useRef<IScannerControls|null>(null);
  const generation = useRef(0);
  const [status,setStatus] = useState("Camera openen…");
  const [mode,setMode] = useState<"opening"|"live"|"idle"|"photo"|"processing"|"result">("opening");
  const [feedback,setFeedback]=useState<ScanFeedback|null>(null);
  const armed=useRef(false);
  const processing=useRef(false);
  const mounted=useRef(false);
  const callbackRef=useRef({onRead,onClose});
  callbackRef.current={onRead,onClose};

  function stop() {
    generation.current++;
    armed.current=false;
    controls.current?.stop();
    controls.current=null;
    stream.current?.getTracks().forEach(track=>track.stop());
    stream.current=null;
    if(video.current){video.current.pause();video.current.srcObject=null;}
  }
  async function finish(code:string) {
    if(!armed.current || processing.current)return;
    // Keep barcode text exactly as read, including leading zeroes.
    if(!discount&&!isScannedBarcode(code))return;
    if(discount){
      const normalized=scannedDiscountCode(code);
      if(!normalized){
        setStatus("Dit is geen geldige kortingsbon-QR. Richt op de QR-code van de kortingsmail.");
        setFeedback({ok:false,message:"Geen kortingsbon"});
        if(!stream.current){armed.current=false;setMode("idle");}
        return;
      }
      code=normalized;
    }
    if(loyalty){
      const normalized=scannedLoyaltyCode(code);
      if(!normalized){
        setStatus("Dit is geen klantenkaart van Baskets4areason. Richt op de QR-code of B4L-barcode.");
        setFeedback({ok:false,message:"Geen klantenkaart"});
        // With a live camera, continue scanning without opening a second camera session.
        // For a photo, allow another photo or a fresh camera session.
        if(!stream.current){armed.current=false;setMode("idle");}
        return;
      }
      code=normalized;
    }
    armed.current=false;
    if(!continuous){
      stop();
      callbackRef.current.onRead(code);
      return;
    }
    processing.current=true;
    setMode("processing");setStatus("Product zoeken…");setFeedback(null);
    try {
      const result=await callbackRef.current.onRead(code);
      if(!mounted.current)return;
      if(result){setFeedback(result);setStatus(result.message);setMode("result");}
      else {setMode("idle");setStatus("Scan gestopt.");}
    } catch {
      if(mounted.current){setFeedback({ok:false,message:"Zoeken mislukt. Probeer opnieuw."});setStatus("Zoeken mislukt. Probeer opnieuw.");setMode("result");}
    } finally {processing.current=false;}
  }
  function nextScan() {
    if(processing.current)return;
    setFeedback(null);
    if(stream.current?.getVideoTracks().some(t=>t.readyState==="live") && controls.current){
      armed.current=true;
      setMode("live");setStatus("Houd de volgende barcode volledig in beeld.");
    } else {void start();}
  }
  function close() {
    if(processing.current)return;
    stop();callbackRef.current.onClose();
  }
  async function start() {
    stop();
    const current=generation.current;
    setFeedback(null);setMode("opening");setStatus("Camera openen…");
    if(!window.isSecureContext || !navigator.mediaDevices?.getUserMedia){
      setMode("idle");setStatus("Live scannen vereist een beveiligde HTTPS-verbinding. Scan een foto of typ de barcode.");return;
    }
    try {
      // Request only video, never microphone access.
      const camera=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}}});
      if(current!==generation.current){camera.getTracks().forEach(t=>t.stop());return;}
      stream.current=camera;
      const reader=await makeReader(kind);
      if(current!==generation.current || !video.current)return;
      const preview=video.current;
      const resultControls=await reader.decodeFromStream(camera,preview,(result)=>{
        if(current!==generation.current||!result)return;
        void finish(result.getText());
      });
      if(current!==generation.current){resultControls.stop();return;}
      controls.current=resultControls;
      armed.current=true;
      setMode("live");setStatus(scanHint);
    } catch(e) {
      if(current!==generation.current)return;
      stop();setMode("idle");setStatus(cameraError(e));
    }
  }
  useEffect(()=>{
    mounted.current=true;
    const el=dialog.current;
    el?.showModal();
    void start();
    function hide(){
      if(document.hidden){
        stop();
        if(!processing.current){setMode("idle");setStatus("Camera gepauzeerd. Tik op Camera opnieuw openen.");}
      }
    }
    document.addEventListener("visibilitychange",hide);
    return ()=>{
      mounted.current=false;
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
    setFeedback(null);setMode("photo");setStatus("Barcode op foto zoeken…");
    const url=URL.createObjectURL(file);
    try {
      const reader=await makeReader(kind);
      if(current!==generation.current)return;
      const result=await reader.decodeFromImageUrl(url);
      if(current!==generation.current)return;
      const code=result.getText();
      if(!discount&&!isScannedBarcode(code))throw new Error("Ongeldige barcode");
      armed.current=true;void finish(code);
    } catch {
      if(current===generation.current){setMode("idle");setStatus("Geen leesbare barcode gevonden. Maak een scherpe foto met de volledige barcode in beeld of probeer live te scannen.");}
    } finally {URL.revokeObjectURL(url);}
  }
  return <dialog ref={dialog} className="barcode-dialog" aria-labelledby={titleId} onCancel={e=>{e.preventDefault();close();}}>
    <div className="barcode-dialog-head">
      <h2 id={titleId}>{discount?"Kortingsbon scannen":loyalty?"Klantenkaart scannen":"Barcode scannen"}</h2>
      <button className="btn secondary barcode-close" type="button" disabled={mode==="processing"} onClick={close} aria-label="Scanner sluiten">{continuous?"Klaar":"Sluiten"}</button>
    </div>
    <div className="barcode-preview">
      <video ref={video} autoPlay muted playsInline aria-label="Camerabeeld"/>
      {(mode==="live"||mode==="opening")&&((loyalty||discount)?<div aria-hidden="true" style={{position:"absolute",left:"50%",top:"50%",transform:"translate(-50%, -50%)",width:"60%",aspectRatio:"1 / 1",border:"2px solid #e8c690",borderRadius:10,boxShadow:"0 0 0 140px #0002",pointerEvents:"none"}}/>:<div className="barcode-target" aria-hidden="true"/>)}
    </div>
    <p className={`barcode-status${feedback ? feedback.ok ? " barcode-read-status" : " error" : ""}`} role="status">{status}</p>
    <div className="barcode-actions">
      {mode==="result"&&<button type="button" className="btn" onClick={nextScan}>Volgende barcode</button>}
      {mode==="idle"&&<button type="button" className="btn" onClick={()=>void start()}>Camera opnieuw openen</button>}
      <label className="btn secondary barcode-photo">
        Scan een foto
        <input type="file" className="visually-hidden" accept="image/*" disabled={mode==="photo"||mode==="processing"} onClick={()=>{stop();setMode("idle");setStatus("Kies een scherpe foto van de barcode.");}} onChange={scanPhoto}/>
      </label>
    </div>
    <p className="muted small">{continuous ? "Scan één artikel per keer. Richt op het volgende artikel en tik op Volgende barcode. De camera blijft open tot je klaar bent." : "De barcode wordt op je toestel gelezen. Camerabeelden worden niet verzonden of opgeslagen."}</p>
  </dialog>;
}

