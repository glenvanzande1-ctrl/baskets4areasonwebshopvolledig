import { requireAdminPage } from "@/lib/admin-page";
import { prisma } from "@/lib/db";
import { ORDER_PAGE_SIZE,orderSearchHref,parseOrderSearch,type SearchParams } from "@/lib/admin-order-search";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import "./orders.css";

const formatDate=new Intl.DateTimeFormat("nl-BE",{timeZone:"Europe/Brussels",dateStyle:"short",timeStyle:"short"});

export default async function Page({searchParams}:{searchParams?:Promise<SearchParams>}){
 await requireAdminPage();
 const filters=parseOrderSearch(await (searchParams??Promise.resolve({})));
 // Filtering must happen in SQL BEFORE pagination; older orders are searchable.
 const count=filters.invalidDate?0:await prisma.order.count({where:filters.where});
 const pages=Math.max(1,Math.ceil(count/ORDER_PAGE_SIZE));
 const page=Math.min(filters.page,pages);
 const orders=filters.invalidDate?[]:await prisma.order.findMany({
  where:filters.where,orderBy:[{createdAt:"desc"},{id:"desc"}],skip:(page-1)*ORDER_PAGE_SIZE,take:ORDER_PAGE_SIZE,
  select:{id:true,orderNumber:true,customerFirstName:true,customerLastName:true,customerEmail:true,status:true,total:true,createdAt:true}
 });
 const current={q:filters.q,date:filters.date,page};
 const hasFilter=!!(filters.q||filters.date);
 return <main className="admin-shell"><section className="admin-card">
  <a className="back" href="/admin">← Beheer</a>
  <div className="topbar"><div><span className="eyebrow">Webshop</span><h1>Bestellingen</h1></div></div>
  <form className="order-search" action="/admin/orders" method="get" role="search">
   <label className="order-search-text" htmlFor="order-query">Zoeken op ordernummer of klant
    <span className="order-search-input"><Search size={18} aria-hidden="true"/><input className="input" type="search" id="order-query" name="q" maxLength={150} placeholder="Ordernummer, naam of e-mailadres" defaultValue={filters.q}/></span>
   </label>
   <label className="order-search-date" htmlFor="order-date">Besteldatum
    <input className="input" type="date" id="order-date" name="date" defaultValue={filters.invalidDate?"":filters.date} min="1900-01-01" max="9998-12-31"/>
   </label>
   <div className="order-search-actions"><button className="btn" type="submit"><Search size={16} aria-hidden="true"/> Zoeken</button><a className="btn secondary" href="/admin/orders">Wissen</a></div>
  </form>
  {filters.invalidDate?<p role="alert" className="order-search-error">Kies een geldige besteldatum.</p>:<div className="order-search-summary" role="status"><strong>{count} {count===1?"bestelling":"bestellingen"}{hasFilter?" gevonden":""}</strong>{count>0&&<span className="muted">{(page-1)*ORDER_PAGE_SIZE+1}–{Math.min(page*ORDER_PAGE_SIZE,count)} van {count}</span>}</div>}
  {orders.length>0?<div className="table-wrap responsive-table"><table><thead><tr><th>Order</th><th>Klant</th><th>Status</th><th>Totaal</th><th>Datum</th><th></th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td data-label="Order"><strong>{o.orderNumber}</strong></td><td data-label="Klant">{o.customerFirstName} {o.customerLastName}<div className="muted small">{o.customerEmail}</div></td><td data-label="Status"><span className="badge ok">{o.status}</span></td><td data-label="Totaal">€ {Number(o.total).toFixed(2).replace(".",",")}</td><td data-label="Datum">{formatDate.format(o.createdAt)}</td><td data-label="Actie"><a className="link" href={orderSearchHref(current,`/admin/orders/${o.id}`)}>Openen</a></td></tr>)}</tbody></table></div>:!filters.invalidDate&&<div className="order-search-empty"><Search size={24} aria-hidden="true"/><strong>{hasFilter?"Geen bestellingen gevonden":"Nog geen bestellingen"}</strong>{hasFilter&&<a href="/admin/orders" className="link">Wis de zoekfilters</a>}</div>}
  {pages>1&&<nav className="order-search-pagination" aria-label="Pagina’s met bestellingen">{page>1?<a className="btn secondary" href={orderSearchHref({...current,page:page-1})}><ChevronLeft size={16}/> Vorige</a>:<span className="order-page-disabled"><ChevronLeft size={16}/> Vorige</span>}<span>Pagina {page} van {pages}</span>{page<pages?<a className="btn secondary" href={orderSearchHref({...current,page:page+1})}>Volgende <ChevronRight size={16}/></a>:<span className="order-page-disabled">Volgende <ChevronRight size={16}/></span>}</nav>}
 </section></main>;
}
