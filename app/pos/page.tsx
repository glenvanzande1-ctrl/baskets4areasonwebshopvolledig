import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import PosRegister from "@/components/PosRegister";
import { sumupEnabled } from "@/lib/sumup";

function euro(value: unknown) {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(Number(value));
}

export default async function PosPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/pos");
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const [today, salesCount, taxes] = await Promise.all([
    prisma.posSale.aggregate({ where: { createdAt: { gte: start }, status: { not: "VOIDED" } }, _sum: { total: true } }),
    prisma.posSale.count({ where: { createdAt: { gte: start }, status: { not: "VOIDED" } } }),
    prisma.taxRate.findMany({ where: { active: true }, orderBy: { percentage: "asc" } }),
  ]);

  return (
    <main className="pos pos-shell pos-shell--keypad">
      <section className="pos-panel pos-panel--kassa">
        <header className="pos-compact-header">
          <div className="pos-compact-brand">
            <Image src="/baskets4areason-logo.png" alt="Baskets4areason" width={240} height={96} className="pos-logo-image" priority />
            <h1>Kassa</h1>
          </div>
          <div className="pos-compact-stats">
            <div><span>Verkopen vandaag</span><strong>{salesCount}</strong></div>
            <div><span>Omzet vandaag</span><strong>{euro(today._sum.total ?? 0)}</strong></div>
            <div className="pos-compact-account"><span>Ingelogd als</span><strong>{session.email}</strong></div>
          </div>
        </header>
        <nav className="pos-compact-nav" aria-label="Kassanavigatie">
          <a href="/pos" aria-current="page">Verkoop</a>
          <a href="/pos/cadeaubon" target="_blank" rel="noopener noreferrer">Cadeaubon verkopen</a>
          <a href="/pos/retour">Retour</a>
          <a href="/pos/historiek">Historiek</a>
          <a href="/pos/testbon?print=1">Testbon afdrukken</a>
          {session.role !== "CASHIER" && <a href="/admin">Beheer</a>}
        </nav>
        <PosRegister sumup={sumupEnabled()} taxRates={taxes.map(t => ({id: t.id, name: t.name, percentage: Number(t.percentage)}))} />
      </section>
    </main>
  );
}
