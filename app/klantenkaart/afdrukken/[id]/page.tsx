import {notFound,redirect} from "next/navigation";
import {requireManager} from "@/lib/admin";
import {prisma} from "@/lib/db";
import {isTestMode} from "@/lib/environment";
import {loyaltyQr} from "@/lib/loyalty-qr";
import PrintLoyaltyCardButton from "@/components/PrintLoyaltyCardButton";

export const dynamic="force-dynamic";
export const metadata={title:"Klantenkaart afdrukken – Baskets4areason",robots:{index:false,follow:false},referrer:"no-referrer" as const};

export default async function Page({params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 if(!await requireManager())redirect("/login?next=/admin/klantenkaarten");
 const card=await prisma.loyaltyCard.findUnique({where:{id},select:{name:true,cardCode:true,active:true,verifiedAt:true}});
 if(!card)notFound();
 const qr=/^B4L-[A-F0-9]{16}$/.test(card.cardCode)?loyaltyQr(card.cardCode):null;
 if(!qr)notFound();
 const status=!card.verifiedAt?"Nog niet bevestigd":!card.active?"Geblokkeerd":null;
 return <main className="loyalty-card-print-page">
  <style>{`
   .loyalty-card-print-page{min-height:100vh;padding:32px 16px;display:grid;align-content:start;justify-items:center;gap:20px}
   .loyalty-card-print-controls{width:min(100%,520px);display:grid;gap:12px}
   .loyalty-card-print-controls h1,.loyalty-card-print-controls p{margin:0}
   .loyalty-card-print-controls .btn{width:fit-content}
   .loyalty-card-print-card{background:white;color:#171717;border:1px solid #9a814a;border-radius:3mm;border-top:1.5mm solid #b68b49;width:85mm;max-width:100%;min-height:54mm;box-sizing:border-box;padding:3mm;display:grid;grid-template-columns:minmax(0,1fr) 32mm;align-items:center;column-gap:2mm;row-gap:1mm;break-inside:avoid}
   .loyalty-card-print-details{display:grid;gap:2mm;min-width:0}
   .loyalty-card-print-brand{font-size:9pt;letter-spacing:.025em;font-weight:800;overflow-wrap:anywhere}
   .loyalty-card-print-name{font-size:12pt;font-weight:700;overflow-wrap:anywhere}
   .loyalty-card-print-caption{font-size:8pt}
   .loyalty-card-print-qr{width:32mm;height:32mm;display:block;background:white}
   .loyalty-card-print-code{font-family:monospace;font-size:9pt;text-align:center;grid-column:1/-1;overflow-wrap:anywhere}
   .loyalty-card-print-status{font-size:8pt;font-weight:800;grid-column:1/-1;text-align:center;border:1px solid currentColor;border-radius:1mm;padding:1mm}
   @media print{
    html:has(.loyalty-card-print-page),body:has(.loyalty-card-print-page){width:auto!important;min-width:0!important;margin:0!important;padding:0!important;background:white!important}
    .loyalty-card-print-page{display:block;min-height:0;margin:0;padding:0;color:black}
    .loyalty-card-print-controls{display:none!important}
    .loyalty-card-print-card{width:85mm;max-width:none;min-height:54mm;margin:0;border-color:black;color:black;box-shadow:none;background:white;print-color-adjust:exact;-webkit-print-color-adjust:exact}
   }
  `}</style>
  <div className="loyalty-card-print-controls no-print">
   <a className="back" href="/admin/klantenkaarten">← Klantenkaartenbeheer</a>
   <h1>Klantenkaart afdrukken</h1>
   <p className="muted">Kaartformaat: circa 85 × 54 mm. Kies je printer en druk af op ware grootte (100%).</p>
   {status&&<p role="status"><strong>{status}.</strong> Deze kaart kan momenteel niet gebruikt worden aan de kassa.</p>}
   <PrintLoyaltyCardButton/>
  </div>
  <article className="loyalty-card-print-card" aria-label="Afdrukvoorbeeld klantenkaart">
   <div className="loyalty-card-print-details">
    <strong className="loyalty-card-print-brand">BASKETS4AREASON</strong>
    <span className="loyalty-card-print-caption">KLANTENKAART</span>
    <strong className="loyalty-card-print-name">{card.name}</strong>
    <span className="loyalty-card-print-caption">Toon deze kaart aan de kassa.</span>
   </div>
   <svg className="loyalty-card-print-qr" role="img" aria-label={"QR-code klantenkaart "+card.cardCode} viewBox={`0 0 ${qr.size} ${qr.size}`} shapeRendering="crispEdges"><rect width={qr.size} height={qr.size} fill="white"/><path d={qr.path} fill="black"/></svg>
   <span className="loyalty-card-print-code">{card.cardCode}</span>
   {status&&<strong className="loyalty-card-print-status">{status} — niet bruikbaar</strong>}
   {isTestMode()&&<strong className="loyalty-card-print-status">TESTKAART</strong>}
  </article>
 </main>
}
