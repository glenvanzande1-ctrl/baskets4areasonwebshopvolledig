"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type Photo = { id: string; url: string; originalUrl?: string | null; altText: string | null; sortOrder: number };
type Choice = File | null | "stop";
type Review = { original: string; edited?: string; title: string; status: string; error?: string };

let worker: Worker | undefined;
let cancelMask: (()=>void) | undefined;
async function maskFor(file: File, status: (text: string) => void): Promise<{mask: Uint8Array; width: number; height: number}> {
  const instance = worker ??= new Worker("/product-photo-worker.mjs", { type: "module" });
  return new Promise((resolve, reject) => {
    const finish = () => { clearTimeout(timer); instance.onmessage = null; instance.onerror = null; cancelMask=undefined; };
    const fail = (message: string) => { finish(); instance.terminate(); worker = undefined; reject(new Error(message)); };
    const timer = setTimeout(() => fail("De AI-bewerking duurde te lang. Probeer opnieuw op een desktop."), 300000);
    cancelMask=()=>fail("Bewerking gestopt.");
    instance.onerror = () => fail("De AI-module is niet beschikbaar. Controleer de installatie en verbinding.");
    instance.onmessage = ({ data }) => {
      if (data.progress !== undefined) status("AI-model downloaden… " + data.progress + "%");
      else if (data.phase) status(data.phase);
      else if (data.error) fail("AI-bewerking mislukt: " + data.error);
      else if (data.mask) { finish(); resolve(data); }
    };
    instance.postMessage({ file });
  });
}
function canvas(w: number, h: number) {
  const c = document.createElement("canvas"); c.width=w; c.height=h;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Afbeeldingsbewerking is niet beschikbaar.");
  return [c,ctx] as const;
}
async function whitePhoto(file: File, status: (text: string) => void) {
  const { mask, width, height } = await maskFor(file,status);
  if (!width || !height || mask.length !== width*height) throw new Error("Ongeldig AI-masker.");
  let left=width, right=-1, top=height, bottom=-1;
  const [m,mc]=canvas(width,height);
  const rgba=mc.createImageData(width,height);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const i=y*width+x, a=mask[i]; rgba.data[i*4+3]=a;
    if(a>40){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  }
  if(right<left || bottom<top) throw new Error("Geen product herkend. Gebruik de originele foto.");
  mc.putImageData(rgba,0,0);
  const image=await createImageBitmap(file);
  try {
    const [subject,sc]=canvas(image.width,image.height);
    sc.drawImage(image,0,0);
    sc.globalCompositeOperation="destination-in";
    sc.drawImage(m,0,0,image.width,image.height);
    const sx=Math.max(0,Math.floor((left-2)*image.width/width)), sy=Math.max(0,Math.floor((top-2)*image.height/height));
    const sw=Math.min(image.width-sx,Math.ceil((right+3)*image.width/width)-sx), sh=Math.min(image.height-sy,Math.ceil((bottom+3)*image.height/height)-sy);
    const [out,ctx]=canvas(1400,1400);
    ctx.fillStyle="#fff";ctx.fillRect(0,0,1400,1400);
    const scale=Math.min(1260/sw,1260/sh);
    const w=sw*scale,h=sh*scale;
    ctx.drawImage(subject,sx,sy,sw,sh,(1400-w)/2,(1400-h)/2,w,h);
    for(const quality of [.88,.8,.7,.6,.5,.4]){
      const blob=await new Promise<Blob|null>(resolve=>out.toBlob(resolve,"image/webp",quality));
      if(blob?.type==="image/webp" && blob.size<1.8*1024*1024) return new File([blob],"product-wit.webp",{type:"image/webp"});
    }
    throw new Error("De bewerkte foto kon niet voldoende worden gecomprimeerd.");
  } finally {image.close();}
}
export class SavedOriginalError extends Error { constructor(public photo: Photo, message: string){super(message);} }
export async function uploadPhoto(productId: string, original: File, edited?: File|null): Promise<Photo> {
  const fd=new FormData();fd.append("file",original);
  const r=await fetch("/api/admin/products/"+productId+"/images",{method:"POST",body:fd});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||"Upload mislukt.");
  if(edited) {
    try{return await applyPhoto(productId,data.image,edited);}
    catch(e){throw new SavedOriginalError(data.image,"De originele foto is opgeslagen, maar de witte versie niet. "+(e instanceof Error?e.message:"Vernieuw de pagina."));}
  }
  return data.image;
}
export async function applyPhoto(productId: string, photo: Photo, edited: File): Promise<Photo> {
  const fd=new FormData();fd.append("file",edited);fd.append("expectedUrl",photo.url);
  const r=await fetch("/api/admin/products/"+productId+"/images/"+photo.id+"/background",{method:"POST",body:fd});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||"Foto opslaan mislukt.");
  return data.image;
}
export async function restorePhoto(productId: string, photo: Photo): Promise<Photo> {
  const r=await fetch("/api/admin/products/"+productId+"/images/"+photo.id+"/background",{method:"DELETE",headers:{"content-type":"application/json"},body:JSON.stringify({expectedUrl:photo.url})});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||"Origineel herstellen mislukt.");
  return data.image;
}
export async function readPhoto(photo: Photo): Promise<File> {
  const r=await fetch(photo.originalUrl||photo.url,{credentials:"omit"});
  if(!r.ok)throw new Error("De foto kan niet worden geopend.");
  const blob=await r.blob();
  if(!blob.type.startsWith("image/"))throw new Error("Ongeldige foto.");
  return new File([blob],"product.webp",{type:blob.type});
}

export function usePhotoReview() {
  const [review,setReview]=useState<Review|null>(null);
  const choice=useRef<((value:Choice)=>void)|null>(null);
  const active=useRef(false);
  useEffect(()=>()=>{if(active.current){active.current=false; cancelMask?.(); choice.current?.("stop");}},[]);
  async function ask(file: File,title: string): Promise<Choice> {
    const original=URL.createObjectURL(file);
    let editedUrl:string|undefined;
    active.current=true;
    setReview({original,title,status:"AI voorbereiden… Eerste gebruik kan enkele minuten duren."});
    try {
      let edited:File|null=null,error:string|undefined;
      try {
        edited=await whitePhoto(file,status=>{if(active.current)setReview({original,title,status});});
        editedUrl=URL.createObjectURL(edited);
      } catch(e){error=e instanceof Error?e.message:"AI-bewerking mislukt.";}
      if(!active.current)return "stop";
      setReview({original,edited:editedUrl,title,status:"",error});
      return await new Promise<Choice>(resolve=>{choice.current=resolve; result.current=edited;});
    } finally {active.current=false;choice.current=null; result.current=null;setReview(null); URL.revokeObjectURL(original);if(editedUrl)URL.revokeObjectURL(editedUrl);}
  }
  const result=useRef<File|null>(null);
  const dialog=review && typeof document!=="undefined" ? createPortal(
    <div role="dialog" aria-modal="true" aria-label="Productfoto vergelijken" style={{position:"fixed",inset:0,zIndex:99999,background:"#0009",display:"grid",placeItems:"center",padding:16}}>
      <section style={{background:"#fff",color:"#222",borderRadius:16,padding:20,width:"min(720px,100%)",maxHeight:"90dvh",overflow:"auto",boxShadow:"0 16px 70px #0005"}}>
        <h2>Productfoto vergelijken</h2><p>{review.title}</p>
        <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:12}}>
          <div><strong>Origineel</strong><img src={review.original} alt="Originele productfoto" style={{width:"100%",aspectRatio:"1",objectFit:"contain",background:"white",border:"1px solid #ddd"}}/></div>
          <div><strong>Witte achtergrond</strong>{review.edited?<img src={review.edited} alt="Bewerkte productfoto" style={{width:"100%",aspectRatio:"1",objectFit:"contain",background:"white",border:"1px solid #ddd"}}/>:<div style={{aspectRatio:"1",display:"grid",placeItems:"center",padding:12,border:"1px solid #ddd"}}>{review.error?"Geen resultaat":<span role="status">{review.status}</span>}</div>}</div>
        </div>
        {review.error&&<p role="alert" className="error">{review.error}</p>}
        {review.edited&&<p>Controleer of verpakking, linten en andere details goed behouden zijn.</p>}
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginTop:16}}>
          {review.edited&&<button type="button" className="btn" onClick={()=>choice.current?.(result.current)}>Witte versie gebruiken</button>}
          {(review.edited||review.error)&&<button type="button" className="btn secondary" onClick={()=>choice.current?.(null)}>Origineel behouden / overslaan</button>}
          <button type="button" className="btn secondary" onClick={()=>{if(choice.current)choice.current("stop");else{active.current=false;cancelMask?.();}}}>Stoppen</button>
        </div>
      </section>
    </div>,document.body) : null;
  return { ask, dialog };
}
