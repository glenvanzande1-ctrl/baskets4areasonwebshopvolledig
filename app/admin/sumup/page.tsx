import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import SumupPairing from "@/components/SumupPairing";
import { sumupEnabled } from "@/lib/sumup";
import { prisma } from "@/lib/db";

export default async function SumupPage(){
 if(!await requireAdmin())redirect("/admin");
 const configured=!!(process.env.SUMUP_API_KEY&&process.env.SUMUP_MERCHANT_CODE);
 const readerId=process.env.SUMUP_READER_ID||"";
 const pending=await prisma.posSumUpAttempt.findMany({where:{activeReader:{not:null}},select:{id:true,status:true,amountCents:true,createdAt:true,clientTransactionId:true},orderBy:{createdAt:"desc"},take:20});
 return <main className="admin-shell"><section className="admin-card">
  <a className="back" href="/admin">← Beheer</a><h1>SumUp Solo</h1>
  <div className="sumup-settings-grid"><div><strong>API</strong><p>{configured?"API-sleutel en merchantcode ingesteld":"Nog niet ingesteld"}</p></div><div><strong>Terminal</strong><p>{readerId||"Nog geen reader-ID"}</p></div><div><strong>Kassakoppeling</strong><p>{sumupEnabled()?"Ingeschakeld":"Uitgeschakeld"}</p></div></div>
  <SumupPairing configured={configured}/>
  <h2>Openstaande betalingen</h2>
  {!pending.length?<p>Geen openstaande SumUp-betalingen.</p>:pending.map(p=><article className="report-box" key={p.id}><strong>€ {(Number(p.amountCents)/100).toFixed(2)} · {p.status}</strong><p>Referentie: {p.id}</p><p>Transactie-ID: {p.clientTransactionId||"Nog niet bekend"}</p><a className="btn secondary" href="/pos">Controleer in kassa</a></article>)}
  <p className="muted">Stop bij een onzekere betaling. Controleer de transactie in je SumUp-dashboard en start geen tweede betaling totdat de status definitief is.</p>
 </section></main>;
}
