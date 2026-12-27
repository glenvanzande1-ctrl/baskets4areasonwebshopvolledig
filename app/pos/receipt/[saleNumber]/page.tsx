import {businessDetails} from "@/lib/business-customer";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import {isTestMode} from "@/lib/environment";
import ReceiptDelivery from "@/components/ReceiptDelivery";

function euro(value: unknown) { return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(Number(value)); }
function date(value: Date) { return new Intl.DateTimeFormat("nl-BE", { dateStyle: "short", timeStyle: "short", timeZone:"Europe/Brussels" }).format(value); }

export default async function ReceiptPage({ params, searchParams }: { params: Promise<{ saleNumber: string }>; searchParams:Promise<{ticket?:string;print?:string}> }) {
  const session = await getSession();
  if (!session) redirect("/login?next=/pos/historiek");
  const { saleNumber } = await params;
  const flags=await searchParams;
  const sale = await prisma.posSale.findUnique({ where: { saleNumber }, include: { items:{orderBy:[{createdAt:"asc"},{id:"asc"}]}, user: true } });
  if (!sale) notFound();
  const billing=businessDetails(sale.businessDetails);
  const taxes = new Map<number, number>();
  for (const item of sale.items) taxes.set(Number(item.taxPercentage), (taxes.get(Number(item.taxPercentage)) ?? 0) + Number(item.taxAmount));
  return (
    <main className="receipt-page">
      <ReceiptDelivery saleNumber={sale.saleNumber} total={euro(sale.total)} autoChoose={flags.ticket==="1"||flags.print==="1"} canEmail={sale.status!=="VOIDED"}/>
      <article className="receipt">
        {isTestMode()&&<div className="receipt-test-mark">TESTTICKET — NIET GELDIG ALS BETAALBEWIJS</div>}
        <div className="receipt-center receipt-header">
          <img className="receipt-logo" src="/baskets4areason-receipt-logo.png" alt="Baskets4areason" />
          <strong className="receipt-brand">BASKETS4AREASON</strong>
          <div>Zandberg 10 · 9240 Zele</div>
        </div>
        <div className="receipt-rule" />
        <div>Bon: {sale.saleNumber}</div>{billing&&<div><strong>{billing.companyName}</strong><br/>BTW: {billing.vatNumber}</div>}<div>{date(sale.createdAt)}</div><div>Kassier: {sale.user.firstName || sale.user.email}</div>
        <div className="receipt-rule" />
        {sale.items.map((item) => <div className="receipt-item" key={item.id}><div><strong>{item.productName}</strong><small>{item.variantLabel}</small><small>{item.quantity} × {euro(item.unitPrice)} · BTW {Number(item.taxPercentage)}%</small></div><strong>{euro(item.lineTotal)}</strong></div>)}
        <div className="receipt-rule" />
        {Number(sale.discountTotal)>0&&<div className="receipt-meta"><span>Kortingscode (inbegrepen)</span><span>− {euro(sale.discountTotal)}</span></div>}
        {sale.loyaltyDiscountCents>0&&<div className="receipt-meta"><span>Puntenkorting (inbegrepen)</span><span>− {euro(sale.loyaltyDiscountCents/100)}</span></div>}
        <div className="receipt-total"><span>TOTAAL</span><strong>{euro(sale.total)}</strong></div>
        {[...taxes.entries()].sort((a,b)=>a[0]-b[0]).map(([rate, amount]) => <div className="receipt-meta" key={rate}><span>BTW {rate}%</span><span>{euro(amount)}</span></div>)}
        {sale.giftPaidCents>0&&<div className="receipt-meta"><span>Cadeaubon</span><span>{euro(sale.giftPaidCents/100)}</span></div>}
        {sale.paymentMethod!=="GIFT_CARD"&&<div className="receipt-meta"><span>{sale.paymentMethod === "CASH" ? "Cash" : "Kaart"}</span><span>{euro(Number(sale.total)-sale.giftPaidCents/100)}</span></div>}
        {sale.paymentMethod === "CASH" && <><div className="receipt-meta"><span>Ontvangen</span><span>{euro(sale.cashReceived ?? 0)}</span></div><div className="receipt-meta"><span>Terug</span><span>{euro(sale.changeDue ?? 0)}</span></div></>}
        {sale.loyaltyCardId&&<><div className="receipt-meta"><span>Gespaarde punten</span><span>+{sale.loyaltyEarnPoints}</span></div>{sale.loyaltySpendPoints>0&&<div className="receipt-meta"><span>Ingewisseld</span><span>−{sale.loyaltySpendPoints}</span></div>}</>}
        <div className="receipt-rule" /><div className="receipt-center">Bedankt voor je aankoop!</div>
      </article>
    </main>
  );
}
