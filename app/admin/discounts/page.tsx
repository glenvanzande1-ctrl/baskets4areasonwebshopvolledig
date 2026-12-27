import { requireAdminPage } from "@/lib/admin-page";
import { prisma } from "@/lib/db";
import {discountQr} from "@/lib/discount-qr";
import DiscountAdmin from "@/components/DiscountAdmin";
function CouponQr({code}:{code:string}){
 try{
  const {size,path}=discountQr(code);
  return <details><summary>QR-code tonen</summary><svg role="img" aria-label="QR-code van kortingsbon" viewBox={`0 0 ${size} ${size}`} width="160" height="160" style={{display:"block",background:"white",maxWidth:"100%"}} shapeRendering="crispEdges"><rect width={size} height={size} fill="white"/><path d={path} fill="black"/></svg></details>;
 }catch{return <span className="muted small">QR niet beschikbaar voor deze code.</span>;}
}
export default async function Page(){
  await requireAdminPage();
  const rows=await prisma.discountCode.findMany({orderBy:{createdAt:"desc"}});return <main className="admin-shell"><section className="admin-card"><a className="back" href="/admin">← Beheer</a><div className="topbar"><div><span className="eyebrow">Webshop &amp; kassa</span><h1>Kortingscodes</h1><p className="muted">Maak procentuele of vaste kortingscodes met geldigheid en minimum bestelbedrag.</p></div></div><DiscountAdmin/><div className="table-wrap responsive-table"><table><thead><tr><th>Code</th><th>Type</th><th>Waarde</th><th>Gebruik</th><th>Geldig</th><th>Status</th></tr></thead><tbody>{rows.map(d=><tr key={d.id}><td data-label="Code"><strong>{d.code}</strong><CouponQr code={d.code}/></td><td data-label="Type">{d.type}</td><td data-label="Waarde">{d.type==="PERCENT"?`${Number(d.value)}%`:`€ ${Number(d.value).toFixed(2).replace(".",",")}`}</td><td data-label="Gebruik">{d.usedCount}{d.reservedCount>0?` (+${d.reservedCount} gereserveerd)`:""}{d.maxUses?` / ${d.maxUses}`:""}</td><td data-label="Geldig">{d.startsAt?d.startsAt.toLocaleDateString("nl-BE"):"Nu"} → {d.endsAt?d.endsAt.toLocaleDateString("nl-BE",{timeZone:"Europe/Brussels"}):"∞"}</td><td data-label="Status"><span className={`badge ${d.active?"ok":"off"}`}>{d.active?"Actief":"Inactief"}</span></td></tr>)}</tbody></table></div></section></main>}
