import { getSession } from "@/lib/auth";
import PrintReceiptButton from "@/components/PrintReceiptButton";

function euro(value: number) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
}

export default async function TestReceiptPage() {
  const session = await getSession();
  if (!session) return null;

  const items = [
    { name: "Voorbeeld ontbijtmand", variant: "Standaard", qty: 1, unit: 29.95, tax: 6 },
    { name: "Voorbeeld geschenkartikel", variant: "Goud", qty: 1, unit: 14.95, tax: 21 },
  ];
  const total = items.reduce((sum, item) => sum + item.qty * item.unit, 0);
  const tax6 = items.filter(i => i.tax === 6).reduce((s,i) => s + (i.qty*i.unit) * 6 / 106, 0);
  const tax21 = items.filter(i => i.tax === 21).reduce((s,i) => s + (i.qty*i.unit) * 21 / 121, 0);

  return (
    <main className="receipt-page">
      <div className="receipt-actions no-print">
        <a className="btn secondary" href="/pos">Terug naar kassa</a>
        <PrintReceiptButton />
      </div>
      <article className="receipt">
        <div className="receipt-center receipt-header">
          <img className="receipt-logo" src="/baskets4areason-receipt-logo.png" alt="Baskets4areason" />
          <strong className="receipt-brand">BASKETS4AREASON</strong>
          <div>Zandberg 10 · 9240 Zele</div>
        </div>
        <div className="receipt-rule" />
        <div><strong>TESTBON — GEEN VERKOOP</strong></div>
        <div>Bon: TEST-EPSON-TMT20IV</div>
        <div>{new Intl.DateTimeFormat("nl-BE", { dateStyle: "short", timeStyle: "short" }).format(new Date())}</div>
        <div>Kassier: {session.email}</div>
        <div className="receipt-rule" />
        {items.map((item) => (
          <div className="receipt-item" key={item.name}>
            <div>
              <strong>{item.name}</strong>
              <small>{item.variant}</small>
              <small>{item.qty} × {euro(item.unit)} · BTW {item.tax}%</small>
            </div>
            <strong>{euro(item.qty * item.unit)}</strong>
          </div>
        ))}
        <div className="receipt-rule" />
        <div className="receipt-total"><span>TOTAAL</span><strong>{euro(total)}</strong></div>
        <div className="receipt-meta"><span>BTW 6%</span><span>{euro(tax6)}</span></div>
        <div className="receipt-meta"><span>BTW 21%</span><span>{euro(tax21)}</span></div>
        <div className="receipt-meta"><span>Betaald</span><span>TEST</span></div>
        <div className="receipt-rule" />
        <div className="receipt-center">Dit is een testbon.<br />Er werd geen verkoop geregistreerd.</div>
      </article>
    </main>
  );
}
