import { requireAdminPage } from "@/lib/admin-page";
import { prisma } from "@/lib/db";
import { getReport } from "@/lib/reporting";
import { ArrowUpRight, ArrowRight, ShoppingBag, ReceiptText, Wallet, Boxes, Plus, Zap, Package, Tags, AlertTriangle, CheckCircle2, ChartNoAxesCombined, Store, UsersRound, Percent } from "lucide-react";

const money=(value:number)=>new Intl.NumberFormat("nl-BE",{style:"currency",currency:"EUR"}).format(value);
const number=(value:number)=>new Intl.NumberFormat("nl-BE").format(value);
const date=(value:Date)=>new Intl.DateTimeFormat("nl-BE",{timeZone:"Europe/Brussels",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}).format(value);
const statuses:Record<string,{label:string;style:string}>={
  PENDING_PAYMENT:{label:"Wacht op betaling",style:"neutral"}, PAID:{label:"Betaald",style:"green"}, PROCESSING:{label:"In verwerking",style:"gold"}, READY_FOR_PICKUP:{label:"Klaar voor afhaling",style:"green"}, SHIPPED:{label:"Verzonden",style:"blue"}, COMPLETED:{label:"Afgerond",style:"green"}, CANCELLED:{label:"Geannuleerd",style:"neutral"}, PAYMENT_FAILED:{label:"Betaling mislukt",style:"red"}, PAYMENT_EXPIRED:{label:"Betaling verlopen",style:"neutral"}, REFUNDED:{label:"Terugbetaald",style:"neutral"}
};

export default async function AdminPage(){
  const session=await requireAdminPage();
  const [report,products,categories,users,taxes,openOrders,recent,location]=await Promise.all([
    getReport("today"),prisma.product.count(),prisma.category.count(),prisma.user.count({where:{active:true}}),
    prisma.taxRate.findMany({where:{active:true},orderBy:{percentage:"asc"},select:{percentage:true}}),
    prisma.order.count({where:{status:{in:["PAID","PROCESSING","READY_FOR_PICKUP","SHIPPED"]}}}),
    prisma.order.findMany({orderBy:{createdAt:"desc"},take:6,select:{id:true,orderNumber:true,customerFirstName:true,customerLastName:true,createdAt:true,total:true,status:true}}),
    prisma.inventoryLocation.findFirst({where:{active:true},orderBy:[{isDefault:"desc"},{name:"asc"}],select:{id:true,name:true}}),
  ]);
  const tracked=location?await prisma.productVariant.findMany({where:{active:true,trackInventory:true,product:{active:true}},select:{inventoryStocks:{where:{locationId:location.id},select:{onHand:true,reserved:true,minStock:true}}}}):[];
  const lowStock=tracked.filter(v=>{const s=v.inventoryStocks[0];return(s?.onHand??0)-(s?.reserved??0)<=(s?.minStock??0);}).length;
  const r=report.summary;
  const displayDate=new Intl.DateTimeFormat("nl-BE",{timeZone:"Europe/Brussels",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(report.end);
  const kpis=[
    {label:"Omzet vandaag",value:money(r.totalGross),detail:"Webshop + kassa, incl. btw",href:"/admin/reports?period=today",icon:Wallet,tone:"gold"},
    {label:"Online bestellingen",value:number(r.onlineOrderCount),detail:"Vandaag betaald",href:"/admin/orders",icon:ShoppingBag,tone:"blue"},
    {label:"Kassaverkopen",value:number(r.posSaleCount),detail:"Vandaag geregistreerd",href:"/admin/pos-sales",icon:ReceiptText,tone:"green"},
    {label:"Lage voorraad",value:location?number(lowStock):"—",detail:location?location.name:"Geen actieve locatie",href:"/admin/inventory",icon:Boxes,tone:lowStock?"alert":"neutral"},
  ];
  const channels=[{label:"Webshop",value:r.onlineGross,icon:ShoppingBag,style:"gold"},{label:"Fysieke winkel",value:r.posGross,icon:Store,style:"ink"}];
  return <main className="aw-dashboard">
    <div className="aw-dash-heading"><div><p className="aw-date">{displayDate}</p><h1>Dashboard</h1><p>Een overzicht van je webshop en fysieke winkel.</p></div><div className="aw-dash-heading-actions"><a className="aw-button aw-button-outline" href="/admin/snel-productbeheer"><Zap size={17}/>Snel productbeheer</a><a className="aw-button aw-button-primary" href="/admin/products/new"><Plus size={19}/>Nieuw product</a></div></div>
    <div className="aw-kpi-grid">{kpis.map(k=><a className="aw-kpi" href={k.href} key={k.label}><div className="aw-kpi-top"><span className={"aw-icon-tile tone-"+k.tone}><k.icon size={20} aria-hidden="true"/></span><ArrowUpRight className="aw-kpi-arrow" size={17} aria-hidden="true"/></div><span className="aw-kpi-label">{k.label}</span><strong className="aw-kpi-value">{k.value}</strong><small>{k.detail}</small></a>)}</div>
    <div className="aw-dash-grid">
      <section className="aw-surface aw-recent">
        <div className="aw-surface-heading"><div><h2>Recente bestellingen</h2><p>Laatste bestellingen uit de webshop</p></div><a className="aw-text-link" href="/admin/orders">Alles bekijken <ArrowRight size={15}/></a></div>
        {recent.length?<div className="aw-recent-table"><table><thead><tr><th>Bestelling</th><th>Klant</th><th>Status</th><th>Bedrag</th><th><span className="visually-hidden">Actie</span></th></tr></thead><tbody>{recent.map(o=>{const state=statuses[o.status]??{label:o.status,style:"neutral"};return <tr key={o.id}><td data-label="Bestelling"><a href={"/admin/orders/"+o.id} className="aw-order-id">{o.orderNumber}</a><small>{date(o.createdAt)}</small></td><td data-label="Klant">{o.customerFirstName} {o.customerLastName}</td><td data-label="Status"><span className={"aw-status "+state.style}>{state.label}</span></td><td data-label="Bedrag" className="aw-order-total">{money(Number(o.total))}</td><td className="aw-row-action"><a href={"/admin/orders/"+o.id} aria-label={"Open bestelling "+o.orderNumber}><ArrowRight size={17}/></a></td></tr>;})}</tbody></table></div>:<div className="aw-dash-empty"><ShoppingBag size={25}/><strong>Nog geen bestellingen</strong><p>Nieuwe bestellingen verschijnen hier automatisch.</p></div>}
      </section>
      <div className="aw-dash-side">
        <section className="aw-surface aw-attention"><div className="aw-surface-heading"><h2>Op te volgen</h2></div>
          <a className="aw-task" href="/admin/orders"><span className={"aw-icon-tile tone-"+(openOrders?"gold":"green")}>{openOrders?<ShoppingBag size={19}/>:<CheckCircle2 size={19}/>}</span><span><strong>{number(openOrders)} openstaande bestellingen</strong><small>Betaald, in verwerking of onderweg</small></span><ArrowRight size={16}/></a>
          <a className="aw-task" href="/admin/inventory"><span className={"aw-icon-tile tone-"+(lowStock?"alert":"green")}>{lowStock||!location?<AlertTriangle size={19}/>:<CheckCircle2 size={19}/>}</span><span><strong>{location?number(lowStock)+" lage voorraadvarianten":"Voorraadlocatie ontbreekt"}</strong><small>{location?"Controleer je beschikbare voorraad":"Voorraadinstellingen openen"}</small></span><ArrowRight size={16}/></a>
        </section>
        <section className="aw-surface aw-channel"><div className="aw-surface-heading"><div><h2>Verkoop vandaag</h2><p>Per verkoopkanaal</p></div><ChartNoAxesCombined size={21} className="aw-muted"/></div>
          {channels.map(c=><div className="aw-channel-row" key={c.label}><div><span><c.icon size={15}/>{c.label}</span><strong>{money(c.value)}</strong></div><div className="aw-channel-track"><span className={c.style} style={{width:r.totalGross>0?Math.max(0,Math.min(100,c.value/r.totalGross*100))+"%":"0%"}}/></div></div>)}
          <a href="/admin/reports?period=today" className="aw-text-link">Bekijk rapportering <ArrowRight size={15}/></a>
        </section>
      </div>
    </div>
    <section className="aw-surface aw-catalog-summary"><div className="aw-surface-heading"><h2>Winkeloverzicht</h2></div><div className="aw-summary-grid">
      <a href="/admin/products"><span className="aw-icon-tile tone-neutral"><Package size={20}/></span><span><strong>{number(products)}</strong><small>Producten</small></span><ArrowRight size={16}/></a>
      <a href="/admin/categories"><span className="aw-icon-tile tone-neutral"><Tags size={20}/></span><span><strong>{number(categories)}</strong><small>Categorieën</small></span><ArrowRight size={16}/></a>
      {session.role==="ADMIN"?<a href="/admin/users"><span className="aw-icon-tile tone-neutral"><UsersRound size={20}/></span><span><strong>{number(users)}</strong><small>Actieve personeelsaccounts</small></span><ArrowRight size={16}/></a>:<div><span className="aw-icon-tile tone-neutral"><UsersRound size={20}/></span><span><strong>{number(users)}</strong><small>Actieve personeelsaccounts</small></span></div>}
      <div><span className="aw-icon-tile tone-neutral"><Percent size={20}/></span><span><strong>{taxes.length?taxes.map(t=>number(Number(t.percentage))+"%").join(" · "):"—"}</strong><small>Actieve BTW-tarieven</small></span></div>
    </div></section>
  </main>;
}
