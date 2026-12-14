import {redirect} from "next/navigation";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {formatGiftCents,giftAvailable} from "@/lib/gift-card-rules";
import GiftAdminActions from "@/components/GiftAdminActions";
const fmt=(d:Date|null)=>d?new Intl.DateTimeFormat("nl-BE",{dateStyle:"medium",timeZone:"Europe/Brussels"}).format(d):"—";
export default async function Page({searchParams}:{searchParams:Promise<{q?:string;status?:string}>}){
 const session=await getSession();if(!session||session.role==="CASHIER")redirect("/login?next=/admin/cadeaubonnen");
 const {q="",status="all"}=await searchParams,now=new Date();
 const cards=await prisma.giftCard.findMany({orderBy:{createdAt:"desc"},select:{id:true,codeLast4:true,recipientEmail:true,recipientName:true,amountCents:true,balanceCents:true,reservedCents:true,status:true,source:true,paymentMethod:true,providerPaymentId:true,paidAt:true,expiresAt:true,emailSentAt:true,createdAt:true,uses:{orderBy:{createdAt:"desc"},select:{id:true,orderId:true,posSaleId:true,amountCents:true,refundedCents:true,status:true,createdAt:true}}}});
 function label(c:typeof cards[number]){
  if(c.status==="PENDING")return "In afwachting";
  if(c.status==="FAILED")return "Betaling beëindigd";
  if(c.status==="BLOCKED")return "Geblokkeerd";
  if(!c.expiresAt||c.expiresAt<=now)return "Vervallen";
  if(c.balanceCents===0)return "Opgebruikt";
  return "Actief";
 }
 const active=cards.filter(c=>label(c)==="Actief");
 const open=active.reduce((sum,c)=>sum+c.balanceCents,0);
 const reserved=cards.reduce((sum,c)=>sum+c.reservedCents,0);
 const soon=active.filter(c=>c.expiresAt!.getTime()-now.getTime()<30*86400000).length;
 const filtered=cards.filter(c=>(status==="all"||label(c)===status)&&(!q||[c.codeLast4,c.recipientEmail,c.recipientName||""].some(s=>s.toLowerCase().includes(q.toLowerCase()))));
 const [orders,sales]=await Promise.all([
  prisma.order.findMany({where:{id:{in:filtered.flatMap(c=>c.uses.flatMap(u=>u.orderId?[u.orderId]:[]))}},select:{id:true,orderNumber:true}}),
  prisma.posSale.findMany({where:{id:{in:filtered.flatMap(c=>c.uses.flatMap(u=>u.posSaleId?[u.posSaleId]:[]))}},select:{id:true,saleNumber:true}})
 ]);
 const orderMap=new Map(orders.map(o=>[o.id,o.orderNumber])),saleMap=new Map(sales.map(s=>[s.id,s.saleNumber]));
 return <main className="admin-shell"><section className="admin-card"><div className="topbar"><div><a className="back" href="/admin">← Beheer</a><h1>Cadeaubonnen</h1></div><div className="actions"><a className="btn" href="/pos/cadeaubon">Cadeaubon verkopen</a><a className="btn secondary" href="/api/admin/gift-cards/export">CSV exporteren</a></div></div>
 <div className="stock-cards"><div><span>Actief</span><strong>{active.length}</strong></div><div><span>Openstaand actief saldo</span><strong>{formatGiftCents(open)}</strong></div><div><span>Gereserveerd (alle bonnen)</span><strong>{formatGiftCents(reserved)}</strong></div><div><span>Vervalt binnen 30 dagen</span><strong>{soon}</strong></div></div>
 <form className="inline-form" method="get"><label>Zoeken op mail, naam of laatste 4 tekens<input className="input" name="q" defaultValue={q}/></label><label>Status<select className="input" name="status" defaultValue={status}>{["all","Actief","Opgebruikt","Vervallen","Geblokkeerd","In afwachting","Betaling beëindigd"].map(x=><option key={x} value={x}>{x==="all"?"Alle":x}</option>)}</select></label><button className="btn secondary">Filteren</button></form>
 {filtered.length===0&&<p className="muted">Geen cadeaubonnen gevonden.</p>}
 {filtered.map(c=>{const state=label(c),days=c.expiresAt?Math.max(0,Math.ceil((c.expiresAt.getTime()-now.getTime())/86400000)):null;return <article className="gift-admin-card" key={c.id}><div className="topbar"><div><h3>B4A-GC-••••-{c.codeLast4}</h3><span>{c.recipientName&&c.recipientName+" · "}{c.recipientEmail}</span></div><span className={state==="Actief"?"badge ok":"badge"}>{state}</span></div>
 <div className="gift-admin-meta"><div><small>Oorspronkelijk</small><strong>{formatGiftCents(c.amountCents)}</strong></div><div><small>Resterend saldo</small><strong>{formatGiftCents(c.balanceCents)}</strong></div><div><small>Beschikbaar om te gebruiken</small><strong>{formatGiftCents(giftAvailable(c,now))}</strong></div><div><small>Gereserveerd</small><strong>{formatGiftCents(c.reservedCents)}</strong></div><div><small>Geldig tot</small><strong>{fmt(c.expiresAt)}{days!==null&&` · ${days} dagen`}</strong></div><div><small>Verkoopkanaal</small><strong>{c.source==="POS"?"Winkel":"Webshop"} · {c.paymentMethod||"—"}</strong></div><div><small>E-mail</small><strong>{c.emailSentAt?fmt(c.emailSentAt):"Nog niet verstuurd"}</strong></div></div>
 <GiftAdminActions id={c.id} canResend={state==="Actief"} canBlock={session.role==="ADMIN"&&state==="Actief"&&c.reservedCents===0} canUnblock={session.role==="ADMIN"&&state==="Geblokkeerd"&&!!c.expiresAt&&c.expiresAt>now} canRefresh={c.status==="PENDING"&&!!c.providerPaymentId}/>
 <details><summary>Gebruikshistoriek ({c.uses.length})</summary>{c.uses.length===0?<p className="muted">Nog niet gebruikt.</p>:c.uses.map(u=><div className="summary-line" key={u.id}><span>{fmt(u.createdAt)} · {u.orderId?<a className="link" href={`/admin/orders/${u.orderId}`}>{orderMap.get(u.orderId)||"Webshoporder"}</a>:u.posSaleId&&saleMap.get(u.posSaleId)?<a className="link" href={`/pos/receipt/${saleMap.get(u.posSaleId)}`}>{saleMap.get(u.posSaleId)}</a>:"Kassaverkoop"}<small>{u.status==="RESERVED"?"Gereserveerd":u.status==="RELEASED"?"Vrijgegeven":"Verzilverd"}{u.refundedCents>0&&` · retour ${formatGiftCents(u.refundedCents)}`}</small></span><strong>{formatGiftCents(u.amountCents)}</strong></div>)}</details></article>})}
 </section></main>;
}
