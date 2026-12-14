import {prisma} from "@/lib/db";
import {validSecret,loyaltyRules} from "@/lib/loyalty";
import {googleConfig} from "@/lib/google-wallet";
import {getCustomerSession} from "@/lib/customer-auth";
import {code128} from "@/lib/loyalty-rules";
import LoyaltyCardActions from "@/components/LoyaltyCardActions";
export const dynamic="force-dynamic";
export const metadata={title:"Mijn klantenkaart – Baskets4areason",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{token:string}>}){
 const {token}=await params;
 const c=validSecret(token)?await prisma.loyaltyCard.findUnique({where:{webToken:token},include:{activities:{take:10,orderBy:{createdAt:"desc"},select:{delta:true,reason:true,createdAt:true}}}}):null;
 if(!c||!c.verifiedAt||!c.active)return <main className="shell"><section className="card"><h1>Klantenkaart niet beschikbaar</h1><a href="/klantenkaart">Vraag een nieuwe link aan</a></section></main>;
 const [r,session]=await Promise.all([loyaltyRules(),getCustomerSession()]);
 const barcode=code128(c.cardCode),points=Math.max(0,c.points),progress=Math.min(100,Math.round(points/r.rewardPoints*100));
 const names:Record<string,string>={POS_EARN:"Aankoop winkel",ORDER_EARN:"Aankoop webshop",REWARD:"Punten ingewisseld",ORDER_RELEASE:"Betaling beëindigd",RETURN_REWARD:"Retour: punten terug",RETURN_EARN:"Retourcorrectie",MANUAL:"Correctie"};
 return <main className="loyalty-wallet"><a className="back" href="/">← Baskets4areason</a><section className="loyalty-digital"><span className="loyalty-brand">BASKETS4AREASON</span><span className="loyalty-kicker">DIGITALE KLANTENKAART</span><h2>{c.name}</h2><div className="loyalty-points">{points}<small> spaarpunten</small></div><div className="loyalty-progress"><div style={{width:progress+"%"}}/></div><p>{points>=r.rewardPoints?"Je beloning is beschikbaar!":"Nog "+(r.rewardPoints-points)+" punten tot je beloning."}</p><p>{r.rewardPoints} punten = € {(r.rewardCents/100).toFixed(2).replace(".",",")} korting</p><div className="loyalty-barcode"><svg viewBox={`0 0 ${barcode.width} 64`} role="img" aria-label="Scanbare klantenkaartbarcode" shapeRendering="crispEdges">{barcode.bars.map(b=><rect key={b.x} x={b.x} y={0} width={b.width} height={64} fill="#111"/>)}</svg><strong>{c.cardCode}</strong></div><small>Toon deze kaart aan de kassa.</small></section>
 <LoyaltyCardActions token={token} google={!!googleConfig()} linked={!!c.customerId} canLink={!!session&&session.email.toLowerCase()===c.email&&!c.customerId} loggedIn={!!session}/>
 <section className="loyalty-history"><h2>Recente punten</h2>{c.activities.length?c.activities.map((a,i)=><div className="summary-line" key={i}><span>{names[a.reason]||"Puntenwijziging"}<small>{a.createdAt.toLocaleDateString("nl-BE",{timeZone:"Europe/Brussels"})}</small></span><strong>{a.delta>0?"+":""}{a.delta}</strong></div>):<p className="muted">Nog geen punten verzameld.</p>}</section></main>
}
