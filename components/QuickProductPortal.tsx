"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import ProductImageManager, { normalizeForUpload } from "@/components/ProductImageManager";
import BarcodeField from "@/components/BarcodeField";

import { usePhotoReview, uploadPhoto, readPhoto, applyPhoto, type Photo as ImageItem } from "./ProductPhotoReview";
type Variant = { id: string; sku: string; barcode: string; name: string; price: string; taxRateId: string; taxName: string; active: boolean; trackInventory: boolean; onHand: number; reserved: number; minStock: number };
export type QuickProduct = { id: string; name: string; description: string; active: boolean; categoryId: string | null; categoryName: string; categoryActive?:boolean; slug: string; images: ImageItem[]; variants: Variant[] };
type Category = { id: string; name: string };
type Tax = { id: string; name: string; percentage: string };
type Location = { id: string; name: string } | null;
type Draft = { file: File; url: string; id: string };
const currency = new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" });
const available = (v: Variant) => Math.max(0, v.onHand - v.reserved);

async function jsonRequest(url: string, method: string, body: unknown) {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Opslaan mislukt. Controleer de verbinding.");
  return data;
}

function CategoryInput({ categories, initial }: { categories: Category[]; initial?: QuickProduct }) {
  return <label>Categorie<select className="input" name="categoryId" defaultValue={initial?.categoryId ?? ""}>
    <option value="">Geen categorie</option>
    {initial?.categoryId && !categories.some(c=>c.id===initial.categoryId) && <option value={initial.categoryId}>{initial.categoryName} (inactief)</option>}
    {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
  </select></label>;
}
function TaxInput({ taxRates, variant }: { taxRates: Tax[]; variant?: Variant }) {
  return <label>BTW-tarief<select name="taxRateId" className="input" required defaultValue={variant?.taxRateId ?? ""}>
    <option value="" disabled>Kies het juiste tarief</option>
    {variant && !taxRates.some(t=>t.id===variant.taxRateId) && <option value={variant.taxRateId}>{variant.taxName} (inactief)</option>}
    {taxRates.map(t=><option value={t.id} key={t.id}>{t.name} ({t.percentage}%)</option>)}
  </select></label>;
}
function ProductFields({ categories, initial }: { categories: Category[]; initial?: QuickProduct }) {
  return <>
    <label>Productnaam<input className="input" name="name" required minLength={2} maxLength={160} placeholder="Bv. Geschenkmand Deluxe" defaultValue={initial?.name ?? ""}/></label>
    <CategoryInput categories={categories} initial={initial}/>
    <label>Beschrijving <span className="qp-optional">(optioneel)</span><textarea name="description" rows={3} className="input" placeholder="Wat zit er in het product?" maxLength={12000} defaultValue={initial?.description ?? ""}/></label>
  </>;
}
function VariantFields({ taxRates, variant }: { taxRates: Tax[]; variant?: Variant }) {
  const [barcode,setBarcode] = useState(variant?.barcode ?? "");
  return <>
    <div className="qp-pair"><label>Prijs incl. BTW (€)<input className="input" type="text" inputMode="decimal" name="price" placeholder="29,95" required defaultValue={variant?.price.replace(".", ",") ?? ""}/></label>
      <TaxInput taxRates={taxRates} variant={variant}/></div>
    <BarcodeField name="barcode" value={barcode} onChange={setBarcode} optional/>
    {variant && <small className="muted">Artikelcode: {variant.sku}</small>}
  </>;
}
function CreateForm({ categories, taxRates, location, onDone, onBusy }: { categories: Category[]; taxRates: Tax[]; location: Location; onDone: (id: string, message: string, open: boolean) => void; onBusy: (busy: boolean) => void }) {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [autoWhite,setAutoWhite]=useState(true);
  const review=usePhotoReview();
  const urls = useRef(new Set<string>());
  const [track, setTrack] = useState(!!location);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const requestId = useRef("");
  const [error,setError] = useState("");
  const [progress,setProgress] = useState("");
  useEffect(() => { const current = urls.current; return () => { current.forEach(url=>URL.revokeObjectURL(url)); current.clear(); }; }, []);
  function add(files: FileList | null) {
    if (!files) return;
    const valid = Array.from(files).filter(f=>f.type.startsWith("image/"));
    if (valid.length !== files.length) setError("Selecteer alleen afbeeldingen.");
    else setError("");
    const added = valid.map(file=>{ const url=URL.createObjectURL(file); urls.current.add(url); return { file, url, id: crypto.randomUUID() }; });
    setDrafts(prev=>[...prev,...added]);
  }
  function remove(d: Draft) {
    URL.revokeObjectURL(d.url); urls.current.delete(d.url); setDrafts(prev=>prev.filter(x=>x.id!==d.id));
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (lock.current) return; lock.current=true; setBusy(true); onBusy(true); setError(""); setProgress("Product voorbereiden…");
    const form = new FormData(e.currentTarget);
    const active = form.get("active")==="on";
    let createdId = "";
    try {
      // Optimaliseer eerst: een onleesbare foto mag geen half product aanmaken.
      const images: { original: File; edited: File|null }[] = [];
      for (let i=0;i<drafts.length;i++) {
        setProgress(`Foto ${i+1} van ${drafts.length} voorbereiden…`);
        const original=await normalizeForUpload(drafts[i].file);
        const edited=autoWhite?await review.ask(original,drafts[i].file.name):null;
        if(edited==="stop")return;
        images.push({original,edited});
      }
      requestId.current ||= crypto.randomUUID();
      setProgress("Product en voorraad opslaan…");
      const data = await jsonRequest("/api/admin/quick-products","POST",{
        requestId: requestId.current, name: String(form.get("name") ?? ""), categoryId: form.get("categoryId") || null,
        description: String(form.get("description") ?? ""), price: String(form.get("price") ?? ""), taxRateId: String(form.get("taxRateId") ?? ""),
        barcode: String(form.get("barcode") ?? ""), trackInventory: track, quantity: track ? Number(form.get("quantity")) : 0,
        active: active && images.length===0,
      });
      createdId = data.id;
      for (let i=0;i<images.length;i++) {
        setProgress(`Foto ${i+1} van ${images.length} uploaden…`);
        await uploadPhoto(createdId,images[i].original,images[i].edited);
      }
      if (active && images.length>0) await jsonRequest(`/api/admin/quick-products/${createdId}`,"PATCH",{active:true});
      onDone(createdId,"Product opgeslagen"+(active ? " en online gezet." : " als verborgen product."),false);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Opslaan mislukt.";
      if (createdId) onDone(createdId,`Product en beginvoorraad zijn opgeslagen. ${message} Controleer de foto's en zichtbaarheid bij dit product. Maak het niet opnieuw aan.`,true);
      else setError(message);
    } finally { lock.current=false; setBusy(false); onBusy(false); setProgress(""); }
  }
  return <form className="qp-form" onSubmit={submit}>
    <fieldset disabled={busy}>
      <div className="qp-photo-drop">
        <div className="qp-photo-icon" aria-hidden="true">▧</div>
        <strong>Productfoto’s</strong><span>Maak een foto of kies foto's uit je galerij.</span>
        <div className="qp-photo-buttons"><label className="btn">Maak foto<input className="visually-hidden" type="file" accept="image/*" capture="environment" onChange={e=>{add(e.target.files);e.target.value="";}}/></label><label className="btn secondary">Kies foto’s<input className="visually-hidden" type="file" accept="image/*" multiple onChange={e=>{add(e.target.files);e.target.value="";}}/></label></div>
      </div>
      <label className="qp-check"><input type="checkbox" checked={autoWhite} onChange={e=>setAutoWhite(e.target.checked)}/> Automatisch witte achtergrond bij opslaan</label>
      {drafts.length>0 && <div className="qp-draft-grid">{drafts.map((d,i)=><div className="qp-draft" key={d.id}><img src={d.url} alt={d.file.name}/>{i===0 ? <small>Hoofdfoto</small> : <button type="button" className="text-btn" onClick={()=>setDrafts(prev=>[d,...prev.filter(x=>x.id!==d.id)])}>Hoofdfoto maken</button>}<button type="button" className="text-btn danger" onClick={()=>remove(d)}>Verwijder</button></div>)}</div>}
      <ProductFields categories={categories}/>
      <VariantFields taxRates={taxRates}/>
      <div className="qp-stock-create">
        <label className="qp-check"><input type="checkbox" checked={track} disabled={!location} onChange={e=>setTrack(e.target.checked)}/> Voorraad opvolgen</label>
        {track ? <label>Beginvoorraad (stuks)<input className="input" name="quantity" type="number" min="0" max="1000000" step="1" defaultValue="0" inputMode="numeric" required/></label> : <small className="muted">Onbeperkt verkoopbaar; er worden geen aantallen afgetrokken.</small>}
        {!location && <small className="muted">Geen actieve voorraadlocatie. Enkel onbeperkte artikelen kunnen worden toegevoegd.</small>}
      </div>
      <label className="qp-check"><input type="checkbox" name="active" defaultChecked/> Zichtbaar in webshop en kassa</label>
    </fieldset>
    {review.dialog}
    {error && <p className="error" role="alert">{error}</p>}
    {progress && <p role="status" className="qp-progress">{progress}</p>}
    <button className="btn qp-save" disabled={busy || !taxRates.length}>{busy ? "Bezig met opslaan…" : "Product opslaan"}</button>
    {!taxRates.length && <p className="error">Er is geen actief BTW-tarief. Contacteer de beheerder.</p>}
  </form>;
}

function EditForm({ product, categories, taxRates, onSaved, onDeleted, onBusy }: { product: QuickProduct; categories: Category[]; taxRates: Tax[]; onSaved: (text: string) => void; onDeleted: (id: string, warning?: string) => void; onBusy: (busy: boolean) => void }) {
  const [busy,setBusy] = useState(false), [error,setError] = useState("");
  const [selected,setSelected] = useState(product.variants[0]?.id ?? "");
  const [photoBusy,setPhotoBusy] = useState(false);
  const [deleting,setDeleting] = useState(false);
  const [deleteError,setDeleteError] = useState("");
  const deletingRef = useRef(false);
  const variant = product.variants.find(v=>v.id===selected);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy || deletingRef.current || photoBusy) return; setBusy(true); onBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      await jsonRequest(`/api/admin/quick-products/${product.id}`, "PATCH", {
        name: String(form.get("name")??""), description: String(form.get("description")??""),
        categoryId: form.get("categoryId") || null, active: form.get("active")==="on",
        ...(variant ? { variant: { id: variant.id, price: String(form.get("price")??""), barcode: String(form.get("barcode")??""), taxRateId: String(form.get("taxRateId")??"") } } : {})
      });
      onSaved("Productgegevens opgeslagen.");
    } catch (e) { setError(e instanceof Error ? e.message : "Opslaan mislukt."); }
    finally { setBusy(false); onBusy(false); }
  }
  async function removeProduct() {
    if (busy || photoBusy || deletingRef.current) return;
    if (!window.confirm(`"${product.name}" definitief verwijderen?\n\nAlle varianten, foto's, winkelmandregels en voorraad (inclusief voorraadmutaties) worden gewist. Eerdere bestellingen en kassabonnen blijven bewaard, maar retouren kunnen niet meer automatisch op voorraad worden gezet. Dit kan niet ongedaan worden gemaakt.`)) return;
    deletingRef.current=true; setDeleting(true); onBusy(true); setDeleteError("");
    try {
      const result = await jsonRequest(`/api/admin/products/${product.id}`, "DELETE", {});
      onDeleted(product.id, result.warning);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : "Product verwijderen mislukt.");
    } finally { deletingRef.current=false; setDeleting(false); onBusy(false); }
  }
  return <div className="qp-editor">
    <fieldset className="qp-photo-fieldset" disabled={busy || deleting}><ProductImageManager key={product.id} productId={product.id} initialImages={product.images} compact onChange={()=>onSaved("Foto’s bijgewerkt.")} onBusyChange={value=>{setPhotoBusy(value);onBusy(value);}}/></fieldset>
    <form className="qp-form" onSubmit={submit}>
      <fieldset disabled={busy || deleting || photoBusy}>
        <ProductFields categories={categories} initial={product}/>
        {product.variants.length>1 && <label>Uitvoering<select className="input" value={selected} onChange={e=>{if(window.confirm("De prijs- en barcodevelden van de huidige uitvoering worden vervangen. Heb je eventuele wijzigingen opgeslagen?"))setSelected(e.target.value);}}>{product.variants.map(v=><option key={v.id} value={v.id}>{v.name} · {v.sku}</option>)}</select></label>}
        {variant && <VariantFields key={variant.id} taxRates={taxRates} variant={variant}/>}
        <label className="qp-check"><input name="active" type="checkbox" defaultChecked={product.active}/> Zichtbaar in webshop en kassa</label>
      </fieldset>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn qp-save" disabled={busy || deleting || photoBusy}>{busy ? "Opslaan…" : "Wijzigingen opslaan"}</button>
    </form>
    <a className="qp-advanced-link" href={`/admin/products/${product.id}`}>Geavanceerd: varianten, SKU en voorraadinstellingen →</a>
    <section className="qp-delete-section">
      <div><h3>Product definitief verwijderen</h3><p>Verwijdert het product uit de webshop en kassa, samen met foto’s, varianten en voorraad. Oude bestel- en kassabonnen blijven bewaard.</p></div>
      <button className="qp-delete-button" type="button" disabled={busy || photoBusy || deleting} onClick={removeProduct}>{deleting ? "Bezig met verwijderen…" : "Product verwijderen"}</button>
      {deleteError && <p className="error" role="alert">{deleteError}</p>}
    </section>
  </div>;
}

function ProductCard({ product, location, edit, onUpdated }: { product: QuickProduct; location: Location; edit: () => void; onUpdated: (message: string) => void }) {
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const [overrides,setOverrides]=useState<Record<string,{onHand:number;reserved:number}>>({});
  const [bulk,setBulk]=useState<string|null>(null);
  const lock=useRef(false);
  // Na een nieuwe server-snapshot worden de actuele waarden weer leidend.
  useEffect(()=>{setOverrides({});},[product]);
  const prices = product.variants.map(v=>Number(v.price));
  const price = prices.length ? currency.format(Math.min(...prices))+(Math.min(...prices)!==Math.max(...prices)?` – ${currency.format(Math.max(...prices))}`:"") : "Geen prijs";
  async function adjust(v: Variant, delta: number) {
    if (!location || lock.current) return;
    if (!Number.isInteger(delta) || delta===0 || Math.abs(delta)>1000000) {setError("Geef een geldig heel aantal op.");return;}
    lock.current=true;setBusy(true);setError("");
    try {
      const result = await jsonRequest(`/api/admin/inventory/${v.id}/adjust`,"POST",{
        locationId:location.id, operation: delta>0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT", quantity:Math.abs(delta), note:"Snel productbeheer",
      });
      setOverrides(old=>({...old,[v.id]:{onHand:result.stock.onHand,reserved:result.stock.reserved}}));
      setBulk(null);onUpdated("Voorraad bijgewerkt.");
    } catch(e) {setError(e instanceof Error ? e.message : "Voorraad aanpassen mislukt.");}
    finally{lock.current=false;setBusy(false);}
  }
  return <article className="qp-product">
    <div className="qp-product-top">
      <button className="qp-thumb" type="button" onClick={edit} aria-label={`Foto’s beheren van ${product.name}`}>{product.images[0] ? <img src={product.images[0].url} alt={product.images[0].altText || product.name}/> : <span aria-hidden="true">▧</span>}</button>
      <div className="qp-product-info"><span className="qp-category">{product.categoryName || "Geen categorie"}</span><h3>{product.name}</h3><strong>{price}</strong><span className={`qp-status ${product.active&&product.categoryActive!==false&&product.variants.some(v=>v.active)?"qp-live":"qp-hidden"}`}>{product.active&&product.categoryActive!==false&&product.variants.some(v=>v.active)?"Zichtbaar":"Verborgen"}</span></div>
      <button className="btn secondary qp-edit" type="button" onClick={edit}>Wijzigen</button>
    </div>
    <div className="qp-stock-list">{product.variants.map(original=>{
      const v = {...original,...overrides[original.id]};
      const amount=available(v);
      return <div className="qp-stock-row" key={v.id}>
        <div className="qp-stock-label"><strong>{product.variants.length>1 ? v.name : "Voorraad"}{!v.active?" · inactief":""}</strong><small>{v.trackInventory ? location ? `${amount} beschikbaar${v.reserved?` · ${v.reserved} gereserveerd`:""}` : "Geen locatie" : "Onbeperkt"}</small></div>
        {v.trackInventory && location && <div className="qp-stepper"><button aria-label={`Eén stuk minder voor ${product.name} ${v.name}`} disabled={busy || amount===0} type="button" onClick={()=>adjust(v,-1)}>−</button><strong title="Fysieke voorraad">{v.onHand}</strong><button aria-label={`Eén stuk meer voor ${product.name} ${v.name}`} disabled={busy} type="button" onClick={()=>adjust(v,1)}>+</button></div>}
        {v.trackInventory && location && <button className="qp-stock-more" type="button" disabled={busy} onClick={()=>setBulk(bulk===v.id?null:v.id)}>Aantal</button>}
        {!v.trackInventory && <a className="qp-stock-more" href={`/admin/products/${product.id}`}>Instellen</a>}
        {bulk===v.id && v.trackInventory && location && <form className="qp-bulk" onSubmit={e=>{e.preventDefault();const form=new FormData(e.currentTarget);const quantity=Number(form.get("quantity"));const delta=form.get("operation")==="out"?-quantity:quantity;adjust(v,delta);}}>
          <label>Wijziging<select className="input" name="operation" disabled={busy}><option value="in">Toevoegen (+)</option><option value="out">Afboeken (−)</option></select></label>
          <label>Aantal<input className="input" name="quantity" type="number" step="1" min="1" max="1000000" inputMode="numeric" required disabled={busy}/></label>
          <button type="submit" className="btn" disabled={busy}>Opslaan</button>
          <a className="qp-stock-more" href={`/admin/inventory/${v.id}`}>Historiek / minimumvoorraad →</a>
        </form>}
      </div>;
    })}</div>
    {error && <p role="alert" className="error">{error}</p>}
  </article>;
}

export default function QuickProductPortal({ products, categories, taxRates, location }: { products: QuickProduct[]; categories: Category[]; taxRates: Tax[]; location: Location }) {
  const router = useRouter();
  const [panel,setPanel]=useState<string|null>(null),[query,setQuery]=useState(""),[filter,setFilter]=useState("all"),[category,setCategory]=useState(""),[notice,setNotice]=useState("");
  const [deletedIds,setDeletedIds]=useState<string[]>([]);
  const [noticeWarning,setNoticeWarning]=useState(false);
  const currentProducts=products.filter(p=>!deletedIds.includes(p.id));
  const selected=currentProducts.find(p=>p.id===panel);
  const panelRef=useRef<HTMLElement>(null);
  const [creating,setCreating]=useState(false);
  const bulkReview=usePhotoReview();
  async function bulkPhotos(){
    if(creating)return;
    const queue=currentProducts.flatMap(p=>p.images.filter(i=>!i.originalUrl).map(i=>({p,i})));
    if(!queue.length){refresh("Geen onbewerkte foto’s gevonden.");return;}
    setCreating(true);let count=0;
    try{for(const {p,i} of queue){
      const edited=await bulkReview.ask(await readPhoto(i),p.name);
      if(edited==="stop")break;if(!edited)continue;
      await applyPhoto(p.id,i,edited);count++;
    } refresh(count+" foto’s bijgewerkt.");}
    catch(e){setNoticeWarning(true);setNotice(count+" foto’s bijgewerkt. "+(e instanceof Error?e.message:"Bewerking gestopt."));router.refresh();}
    finally{setCreating(false);}
  }
  useEffect(()=>{if(!creating)return;const guard=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue="";};window.addEventListener("beforeunload",guard);return()=>window.removeEventListener("beforeunload",guard);},[creating]);
  function open(id: string) { if(creating)return; setPanel(id);setNotice("");requestAnimationFrame(()=>panelRef.current?.scrollIntoView({behavior:"smooth",block:"start"})); }
  function refresh(message: string) { setNoticeWarning(false);setNotice(message); router.refresh(); }
  function deleted(id: string, warning?: string) { setDeletedIds(old=>[...old,id]);setPanel(null);setNoticeWarning(!!warning);setNotice(warning || "Product definitief verwijderd.");router.refresh(); }
  function done(id: string, message: string, openEditor: boolean) { setPanel(openEditor?id:null);setFilter("all");setCategory("");setQuery("");refresh(message); }
  const q=query.trim().toLowerCase();
  const visible=currentProducts.filter(p=>(!q||[p.name,p.categoryName,...p.variants.flatMap(v=>[v.sku,v.barcode])].some(val=>val.toLowerCase().includes(q)))&&(!category||p.categoryId===category)&&(
    filter==="all" || filter==="photos"&&!p.images.length || filter==="stock"&&p.variants.some(v=>v.trackInventory&&available(v)<=v.minStock) || filter==="hidden"&&(!p.active||!p.variants.some(v=>v.active))
  ));
  return <main className="qp-shell">
    <header className="qp-header"><div><a className="qp-back" href="/admin">← Beheer</a><h1>Snel productbeheer</h1><p>Producten, foto’s en voorraad op één plek.</p></div><a className="qp-full" href="/admin/products">Uitgebreid beheer ↗</a></header>
    <div className="qp-toolbar"><button className="btn qp-new" type="button" disabled={creating} onClick={()=>open("new")}>+ Nieuw product</button><button className="btn secondary" type="button" disabled={creating} onClick={bulkPhotos}>Alle productfoto’s wit maken</button><a href="/admin/categories" className="btn secondary">Categorieën</a><a href="/admin/inventory" className="btn secondary">Voorraadhistoriek</a></div>
    {bulkReview.dialog}
    {notice&&<p className={noticeWarning?"qp-notice qp-notice-warning":"qp-notice"} role="status">{notice}</p>}
    {panel&&<section className="qp-panel" ref={panelRef}><div className="qp-panel-head"><h2>{panel==="new"?"Nieuw product":selected?.name??"Product laden…"}</h2><button className="btn secondary" type="button" disabled={creating} onClick={()=>setPanel(null)}>Sluiten</button></div>
      {panel==="new" ? <CreateForm key="new" categories={categories} taxRates={taxRates} location={location} onDone={done} onBusy={setCreating}/> : selected ? <EditForm key={selected.id} product={selected} categories={categories} taxRates={taxRates} onSaved={refresh} onDeleted={deleted} onBusy={setCreating}/> : <p>Productgegevens ophalen…</p>}
    </section>}
    <section className="qp-catalog"><div className="qp-catalog-head"><h2>Mijn producten <span>{currentProducts.length}</span></h2>{location&&<small>Voorraadlocatie: {location.name}</small>}</div>
      <div className="qp-filters"><input className="input" aria-label="Zoek product" placeholder="Zoek op naam, SKU of barcode…" value={query} onChange={e=>setQuery(e.target.value)}/><select className="input" aria-label="Filter op categorie" value={category} onChange={e=>setCategory(e.target.value)}><option value="">Alle categorieën</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
      <div className="qp-tabs" aria-label="Productfilter">{[["all","Alle producten"],["stock","Lage voorraad"],["photos","Zonder foto"],["hidden","Verborgen"]].map(([value,label])=><button type="button" aria-pressed={filter===value} className={filter===value?"selected":""} key={value} onClick={()=>setFilter(value)}>{label}</button>)}</div>
      {visible.length ? <div className="qp-products">{visible.map(p=><ProductCard key={p.id} product={p} location={location} edit={()=>open(p.id)} onUpdated={refresh}/>)}</div> : <div className="empty-state">Geen producten gevonden.</div>}
    </section>
  </main>;
}
