import {businessDetails} from "@/lib/business-customer";
import {redirect} from "next/navigation";
import {requireManager} from "@/lib/admin";
import { prisma } from "@/lib/db";
function euro(v:unknown){return new Intl.NumberFormat("nl-BE",{style:"currency",currency:"EUR"}).format(Number(v));}
function dt(v:Date){return new Intl.DateTimeFormat("nl-BE",{dateStyle:"short",timeStyle:"short"}).format(v);}
export default async function AdminPosSales(){
 if(!await requireManager())redirect("/login?next=/admin/pos-sales");
 const start=new Date();start.setHours(0,0,0,0);
 const [sales,day,cash,card]=await Promise.all([
  prisma.posSale.findMany({include:{user:true,items:true,returns:true},orderBy:{createdAt:"desc"},take:200}),
  prisma.posSale.aggregate({where:{createdAt:{gte:start},status:{not:"VOIDED"}},_sum:{total:true,giftPaidCents:true},_count:true}),
  prisma.posSale.aggregate({where:{createdAt:{gte:start},paymentMethod:"CASH",status:{not:"VOIDED"}},_sum:{total:true,giftPaidCents:true}}),
  prisma.posSale.aggregate({where:{createdAt:{gte:start},paymentMethod:"CARD",status:{not:"VOIDED"}},_sum:{total:true,giftPaidCents:true}}),
 ]);
 const syncs=await prisma.billitInvoiceSync.findMany({where:{sourceType:"POS_SALE",sourceId:{in:sales.map(s=>s.id)}}});
 const syncMap=new Map(syncs.map(s=>[s.sourceId,s]));
 return <main className="admin-shell"><section className="admin-card"><div className="topbar"><div><a className="back" href="/admin">← Beheer</a><h1>Kassaverkopen</h1></div><a className="btn" href="/pos">Open kassa</a></div>
  <div className="stock-cards"><div><span>Omzet vandaag</span><strong>{euro(day._sum.total??0)}</strong></div><div><span>Verkopen vandaag</span><strong>{day._count}</strong></div><div><span>Cash</span><strong>{euro(Number(cash._sum.total??0)-(cash._sum.giftPaidCents??0)/100)}</strong></div><div><span>Kaart</span><strong>{euro(Number(card._sum.total??0)-(card._sum.giftPaidCents??0)/100)}</strong></div><div><span>Cadeaubonnen verzilverd</span><strong>{euro((day._sum.giftPaidCents??0)/100)}</strong></div></div>
  <div className="table-wrap responsive-table"><table><thead><tr><th>Bon</th><th>Datum</th><th>Kassier</th><th>Klant</th><th>Betaling</th><th>Status</th><th>Retouren</th><th>Billit</th><th>Totaal</th></tr></thead><tbody>{sales.map(s=><tr key={s.id}><td data-label="Bon"><a className="link" href={`/pos/receipt/${s.saleNumber}`}>{s.saleNumber}</a></td><td data-label="Datum">{dt(s.createdAt)}</td><td data-label="Kassier">{s.user.firstName||s.user.email}</td><td data-label="Klant">{businessDetails(s.businessDetails)?.companyName||"Particulier"}{businessDetails(s.businessDetails)&&<><br/><small>{businessDetails(s.businessDetails)?.vatNumber}</small></>}</td><td data-label="Betaling">{s.paymentMethod==="GIFT_CARD"?"Cadeaubon":(s.paymentMethod==="CASH"?"Cash":"Kaart")+(s.giftPaidCents?" + cadeaubon":"")}</td><td data-label="Status">{s.status}</td><td data-label="Retouren">{s.returns.length}</td><td data-label="Billit">{syncMap.get(s.id)?.status==="SENT"?"✓":syncMap.get(s.id)?.status==="FAILED"?"⚠":"—"}</td><td data-label="Totaal"><strong>{euro(s.total)}</strong></td></tr>)}</tbody></table></div>
 </section></main>;
}
