"use client";

import { useRef, useState } from "react";

import { usePhotoReview, SavedOriginalError, uploadPhoto, applyPhoto, restorePhoto, readPhoto, type Photo as ProductImage } from "./ProductPhotoReview";

async function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      value => value ? resolve(value) : reject(new Error("Afbeelding optimaliseren mislukt.")),
      "image/webp",
      quality,
    );
  });
}

async function loadImageSource(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
  try {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Dit afbeeldingsformaat kan door deze browser niet worden geopend."));
        el.src = url;
      });
      return { source: img, width: img.naturalWidth, height: img.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function normalizeForUpload(file: File): Promise<File> {
  // Voor de gebruiker geldt geen praktische bestandsgrootte-limiet meer:
  // de originele foto wordt nooit rechtstreeks naar Vercel gestuurd. We openen
  // hem lokaal in de browser en maken er altijd een compacte webshopversie van.
  const image = await loadImageSource(file);

  const canvasSize = 1400;
  const canvas = document.createElement("canvas");
  canvas.width = canvasSize;
  canvas.height = canvasSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    image.close?.();
    throw new Error("Afbeelding optimaliseren is niet beschikbaar in deze browser.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvasSize, canvasSize);

  const scale = Math.min(canvasSize / image.width, canvasSize / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const x = Math.round((canvasSize - width) / 2);
  const y = Math.round((canvasSize - height) / 2);
  ctx.drawImage(image.source, x, y, width, height);
  image.close?.();

  // Vercel heeft wél een harde requestlimiet. Daarom zorgen we automatisch dat
  // de gegenereerde upload daar ruim onder blijft. De gebruiker hoeft hier niets
  // van te merken of zelf foto's te verkleinen.
  const targetBytes = 1.8 * 1024 * 1024;
  const qualities = [0.86, 0.80, 0.74, 0.68, 0.62, 0.56, 0.50, 0.44, 0.38];
  let blob: Blob | null = null;

  for (const quality of qualities) {
    blob = await canvasToWebp(canvas, quality);
    if (blob.size <= targetBytes) break;
  }

  // 1400x1400 WebP hoort normaal altijd onder de limiet te vallen. Indien een
  // browser uitzonderlijk grote WebP's produceert, schalen we transparant verder.
  if (!blob || blob.size > targetBytes) {
    const smaller = document.createElement("canvas");
    smaller.width = 1100;
    smaller.height = 1100;
    const sctx = smaller.getContext("2d");
    if (!sctx) throw new Error("Afbeelding optimaliseren is mislukt.");
    sctx.fillStyle = "#ffffff";
    sctx.fillRect(0, 0, 1100, 1100);
    sctx.drawImage(canvas, 0, 0, 1100, 1100);
    blob = await canvasToWebp(smaller, 0.72);
  }

  return new File(
    [blob],
    `${file.name.replace(/\.[^.]+$/, "") || "product"}.webp`,
    { type: "image/webp" },
  );
}

export default function ProductImageManager({ productId, initialImages, compact = false, onChange, onBusyChange }: { productId: string; initialImages: ProductImage[]; compact?: boolean; onChange?: () => void; onBusyChange?: (busy: boolean) => void }) {
  const [images, setImages] = useState([...initialImages].sort((a,b)=>a.sortOrder-b.sortOrder));
  const [busy, setBusy] = useState(false);
  function operationBusy(value: boolean) { setBusy(value); onBusyChange?.(value); }
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [autoWhite,setAutoWhite]=useState(true);
  const review=usePhotoReview();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    operationBusy(true); setError("");
    try {
      for (const original of Array.from(files)) {
        const optimized = await normalizeForUpload(original);
        const edited=autoWhite?await review.ask(optimized,original.name):null;
        if(edited==="stop")break;
        const photo=await uploadPhoto(productId,optimized,edited);
        setImages(prev => [...prev, photo]);
        onChange?.();
      }
      if (inputRef.current) inputRef.current.value = "";
    } catch (e) { if(e instanceof SavedOriginalError){setImages(prev=>[...prev,e.photo]);onChange?.();} setError(e instanceof Error?e.message:"Upload mislukt."); }
    finally { if (inputRef.current) inputRef.current.value = ""; operationBusy(false); }
  }

  async function editBackground(list: ProductImage[]) {
    operationBusy(true);setError("");
    try {
      for(const img of list){
        const original=await readPhoto(img);
        const edited=await review.ask(original,img.altText||"Productfoto");
        if(edited==="stop")break;
        if(!edited)continue;
        const updated=await applyPhoto(productId,img,edited);
        setImages(prev=>prev.map(p=>p.id===updated.id?updated:p));
        onChange?.();
      }
    } catch(e){setError(e instanceof Error?e.message:"Foto bewerken mislukt.");}
    finally{operationBusy(false);}
  }
  async function restore(img:ProductImage){
    if(!confirm("De originele foto terugzetten?"))return;
    operationBusy(true);setError("");
    try{const updated=await restorePhoto(productId,img);setImages(prev=>prev.map(p=>p.id===updated.id?updated:p));onChange?.();}
    catch(e){setError(e instanceof Error?e.message:"Herstellen mislukt.");}
    finally{operationBusy(false);}
  }

  async function saveOrder(next: ProductImage[]) {
    try {
      const res = await fetch(`/api/admin/products/${productId}/images/reorder`, { method:"PATCH", headers:{"content-type":"application/json"}, body:JSON.stringify({ orderedIds: next.map(x=>x.id) }) });
      if (!res.ok) throw new Error("Volgorde opslaan mislukt. Vernieuw de pagina.");
      setImages(next.map((img,i)=>({ ...img, sortOrder:i })));
      onChange?.();
      return true;
    } catch (e) { setError(e instanceof Error ? e.message : "Volgorde opslaan mislukt."); return false; }
  }

  async function makePrimary(index:number) {
    if (index===0) return;
    operationBusy(true); setError("");
    const next=[images[index], ...images.filter((_,i)=>i!==index)];
    await saveOrder(next); operationBusy(false);
  }

  async function move(index:number, direction:-1|1) {
    const target=index+direction; if(target<0||target>=images.length) return;
    operationBusy(true); setError("");
    const next=[...images]; [next[index],next[target]]=[next[target],next[index]];
    await saveOrder(next); operationBusy(false);
  }

  async function remove(imageId:string) {
    if(!confirm("Deze productfoto verwijderen?")) return;
    operationBusy(true); setError("");
    try {
      const res=await fetch(`/api/admin/products/${productId}/images/${imageId}`,{method:"DELETE"});
      const data=await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(data.error||"Verwijderen mislukt.");
      setImages(prev=>prev.filter(x=>x.id!==imageId).map((x,i)=>({...x,sortOrder:i})));
      onChange?.();
    } catch(e) { setError(e instanceof Error ? e.message : "Verwijderen mislukt."); }
    finally { operationBusy(false); }
  }

  return <section className="image-manager">
    <div className="section-title">
      <div><h2>Productfoto&apos;s</h2><p className="muted">{compact ? "Voeg foto’s toe, wijzig de volgorde of kies een hoofdfoto." : "Upload eender welke beeldverhouding. Elke foto wordt automatisch genormaliseerd naar 1400 × 1400 en verschijnt overal in dezelfde vierkante verhouding."}</p></div>
      <div className="qp-photo-buttons">{compact && <label className={`btn secondary ${busy?"disabled":""}`}>Maak foto<input className="visually-hidden" type="file" accept="image/*" capture="environment" disabled={busy} onChange={e=>{upload(e.target.files);e.target.value="";}}/></label>}<label className={`btn ${busy?"disabled":""}`}>+ Foto uploaden<input ref={inputRef} className="visually-hidden" type="file" accept="image/*" multiple disabled={busy} onChange={e=>upload(e.target.files)}/></label></div>
    </div>
    {!compact && <p className="muted small">JPG, PNG, WebP of AVIF. Foto’s van een smartphone worden vóór de upload automatisch extra gecomprimeerd. Grote foto&apos;s worden vóór de upload automatisch verkleind en geoptimaliseerd.</p>}
    <label className="qp-check"><input type="checkbox" checked={autoWhite} disabled={busy} onChange={e=>setAutoWhite(e.target.checked)}/> Automatisch witte achtergrond bij upload</label>
    {images.some(i=>!i.originalUrl)&&<button type="button" className="btn secondary" disabled={busy} onClick={()=>editBackground(images.filter(i=>!i.originalUrl))}>Alle onbewerkte foto’s wit maken</button>}
    {review.dialog}
    {error&&<p className="error">{error}</p>}
    {images.length===0 ? <div className="empty-state">Nog geen foto&apos;s. De eerste upload wordt automatisch de hoofdfoto.</div> : <div className="image-admin-grid">{images.map((img,index)=><article className="image-admin-card" key={img.id}>
      <div className="image-square"><img src={img.url} alt={img.altText||"Productfoto"}/>{index===0&&<span className="primary-label">★ Hoofdfoto</span>}</div>
      <div className="image-admin-actions">
        {index!==0&&<button type="button" className="text-btn" disabled={busy} onClick={()=>makePrimary(index)}>Hoofdfoto maken</button>}
        <div><button type="button" className="mini-btn" disabled={busy||index===0} onClick={()=>move(index,-1)}>←</button><button type="button" className="mini-btn" disabled={busy||index===images.length-1} onClick={()=>move(index,1)}>→</button></div>
        <button type="button" className="text-btn" disabled={busy} onClick={()=>editBackground([img])}>{img.originalUrl?"Opnieuw wit maken":"Witte achtergrond"}</button>
        {img.originalUrl&&<button type="button" className="text-btn" disabled={busy} onClick={()=>restore(img)}>Origineel herstellen</button>}
        <button type="button" className="text-btn danger" disabled={busy} onClick={()=>remove(img.id)}>Verwijderen</button>
      </div>
    </article>)}</div>}
  </section>;
}
