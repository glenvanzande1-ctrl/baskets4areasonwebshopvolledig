"use client";
import { useEffect, useMemo, useState } from "react";

type C = { id:string; name:string; slug:string; active:boolean; productCount:number; productIds:string[] };
type P = { id:string; name:string; active:boolean; categoryId:string|null };

export default function CategoriesPage() {
  const [items,setItems]=useState<C[]>([]);
  const [products,setProducts]=useState<P[]>([]);
  const [name,setName]=useState("");
  const [error,setError]=useState("");
  const [success,setSuccess]=useState("");
  const [editing,setEditing]=useState<string|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const [saving,setSaving]=useState(false);
  const [filter,setFilter]=useState("");
  const [changing,setChanging]=useState<string|null>(null);

  async function load(){
    const [r,p]=await Promise.all([
      fetch("/api/admin/categories",{cache:"no-store"}),
      fetch("/api/admin/categories/products",{cache:"no-store"}),
    ]);
    if(r.ok) setItems(await r.json());
    if(p.ok) setProducts(await p.json());
  }
  useEffect(()=>{load()},[]);

  async function add(e:React.FormEvent){
    e.preventDefault(); setError(""); setSuccess("");
    const r=await fetch("/api/admin/categories",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name})});
    const d=await r.json();
    if(!r.ok){setError(d.error||"Mislukt");return;}
    setName(""); setSuccess("Categorie toegevoegd."); await load();
  }
  async function remove(id:string){
    if(!confirm("Categorie verwijderen? Producten blijven bestaan zonder categorie en kunnen daardoor opnieuw zichtbaar worden in de webshop."))return;
    await fetch(`/api/admin/categories?id=${id}`,{method:"DELETE"});
    if(editing===id)setEditing(null);
    await load();
  }
  async function toggleVisibility(c:C){
    const active=!c.active;
    if(!window.confirm(active?`Categorie "${c.name}" opnieuw tonen in de webshop? Individueel verborgen producten blijven verborgen.`:`Categorie "${c.name}" en haar ${c.productCount} product(en) verbergen voor webshopklanten? De kassa blijft beschikbaar.`))return;
    setChanging(c.id);setError("");setSuccess("");
    try{
      const r=await fetch("/api/admin/categories",{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({id:c.id,active})});
      const data=await r.json();
      if(!r.ok||data.active!==active)throw new Error(data.error||"Status wijzigen mislukt.");
      setItems(current=>current.map(item=>item.id===c.id?{...item,active}:item));
      setSuccess(active?"Categorie opnieuw zichtbaar in de webshop.":"Categorie verborgen voor webshopklanten.");
    }catch(e){setError(e instanceof Error?e.message:"Status wijzigen mislukt.")}
    finally{setChanging(null);}
  }
  function openProducts(c:C){
    setEditing(c.id);
    setSelected(c.productIds || []);
    setFilter(""); setError(""); setSuccess("");
  }
  function toggleProduct(id:string){
    setSelected(current=>current.includes(id)?current.filter(x=>x!==id):[...current,id]);
  }
  async function saveProducts(){
    if(!editing)return;
    setSaving(true);setError("");setSuccess("");
    const r=await fetch(`/api/admin/categories/${editing}/products`,{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({productIds:selected})});
    const d=await r.json();
    if(!r.ok){setError(d.error||"Opslaan mislukt.");setSaving(false);return;}
    setSuccess(`${d.productCount} product(en) aan de categorie gekoppeld.`);
    setSaving(false); await load();
  }

  const activeCategory=items.find(c=>c.id===editing);
  const visibleProducts=useMemo(()=>{const q=filter.trim().toLowerCase();return products.filter(p=>!q||p.name.toLowerCase().includes(q));},[products,filter]);

  return <main className="admin-shell"><section className="admin-card">
    <a className="back" href="/admin">← Beheer</a>
    <h1>Categorieën</h1>
    <p className="muted">Beheer producttoewijzingen en de zichtbaarheid van categorieën in de webshop. Verborgen categorieën blijven beschikbaar in de fysieke kassa.</p>
    <form className="inline-form" onSubmit={add}><input className="input" value={name} onChange={e=>setName(e.target.value)} required placeholder="bv. Ontbijtmanden"/><button className="btn">Toevoegen</button></form>
    {error&&<p className="error">{error}</p>}{success&&<p className="success-message">✓ {success}</p>}
    <div className="category-list">{items.map(c=><div className="category-row" key={c.id}><div><strong>{c.name}</strong> <span className={`badge ${c.active?"ok":"off"}`}>{c.active?"Zichtbaar webshop":"Verborgen webshop"}</span><div className="small muted">{c.productCount} product(en) · {c.slug}</div></div><div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button className="btn secondary" type="button" disabled={changing!==null||saving} onClick={()=>toggleVisibility(c)}>{changing===c.id?"Bezig…":c.active?"Inactief zetten":"Activeren"}</button><button className="btn secondary" type="button" onClick={()=>openProducts(c)}>Producten beheren</button><button className="text-btn danger" disabled={changing!==null||saving} onClick={()=>remove(c.id)}>Verwijderen</button></div></div>)}</div>

    {activeCategory&&<div className="admin-card" style={{marginTop:24,padding:20}}>
      <div className="topbar"><div><span className="eyebrow">Categorie</span><h2>{activeCategory.name}</h2><p className="muted">Selecteer zoveel producten als je wilt. Er is geen limiet.</p></div><button type="button" className="text-btn" onClick={()=>setEditing(null)}>Sluiten</button></div>
      <input className="input" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Zoek product…" style={{marginBottom:14}}/>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(240px,1fr))",gap:10,maxHeight:430,overflow:"auto",padding:"4px"}}>
        {visibleProducts.map(p=><label key={p.id} style={{display:"flex",gap:10,alignItems:"center",padding:"12px",border:"1px solid #e5dfd6",borderRadius:12,background:selected.includes(p.id)?"#f7f0e6":"white",cursor:"pointer"}}><input type="checkbox" checked={selected.includes(p.id)} onChange={()=>toggleProduct(p.id)}/><span><strong>{p.name}</strong><small className="muted" style={{display:"block"}}>{p.active?"Actief":"Verborgen"}{p.categoryId&&p.categoryId!==activeCategory.id?" · momenteel in andere categorie":""}</small></span></label>)}
      </div>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,marginTop:16,flexWrap:"wrap"}}><strong>{selected.length} product(en) geselecteerd</strong><button type="button" className="btn" disabled={saving} onClick={saveProducts}>{saving?"Opslaan…":"Producten opslaan"}</button></div>
    </div>}
  </section></main>;
}
