import Image from "next/image";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import PosRegister from "@/components/PosRegister";

function euro(value: unknown) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(Number(value));
}

export default async function PosPage() {
  const session = await getSession();
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const [today, salesCount] = await Promise.all([
    prisma.posSale.aggregate({ where: { createdAt: { gte: start }, status: { not: "VOIDED" } }, _sum: { total: true } }),
    prisma.posSale.count({ where: { createdAt: { gte: start }, status: { not: "VOIDED" } } }),
  ]);

  return (
    <main className="pos pos-shell">
      <section className="pos-panel pos-panel--kassa">
        <div className="pos-brandbar">
          <div className="pos-brandbox">
            <div className="pos-logo-wrap">
              <Image src="/baskets4areason-logo.png" alt="Baskets4areason" width={240} height={96} className="pos-logo-image" priority />
            </div>
            <div>
              <span className="eyebrow">Baskets4areason</span>
              <h1>Kassa</h1>
              <p className="muted">Snelle kassaweergave voor scanverkoop, vrije verkoop en vlotte afrekening op iPad of desktop.</p>
            </div>
          </div>

          <div className="pos-summary-grid">
            <div className="pos-summary-card">
              <span>Verkopen vandaag</span>
              <strong>{salesCount}</strong>
            </div>
            <div className="pos-summary-card">
              <span>Omzet vandaag</span>
              <strong>{euro(today._sum.total ?? 0)}</strong>
            </div>
            <div className="pos-summary-card">
              <span>Ingelogd als</span>
              <strong>{session?.email ?? "Onbekend"}</strong>
            </div>
          </div>
        </div>

        <div className="pos-toolbar">
          <a className="btn secondary" href="/pos/testbon?print=1">Testbon afdrukken</a>
          <a className="btn secondary" href="/pos/retour">Retour</a>
          <a className="btn secondary" href="/pos/historiek">Historiek</a>
          {session?.role !== "CASHIER" && <a className="btn secondary" href="/admin">Beheer</a>}
        </div>

        <PosRegister />
      </section>
    </main>
  );
}
