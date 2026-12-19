import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function AdminPage() {
  const session = await getSession();
  const location = await prisma.inventoryLocation.findFirst({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] });
  const [users, taxRates, products, categories, variants, orders, posSales] = await Promise.all([
    prisma.user.count(),
    prisma.taxRate.findMany({ orderBy: { percentage: "asc" } }),
    prisma.product.count(),
    prisma.category.count(),
    prisma.productVariant.findMany({ where: { active: true, product: { active: true } }, include: { inventoryStocks: location ? { where: { locationId: location.id } } : false } }),
    prisma.order.count(),
    prisma.posSale.count(),
  ]);
  const lowStock = variants.filter(v => { if (!v.trackInventory) return false; const s = location ? v.inventoryStocks[0] : undefined; return (s?.onHand ?? 0) - (s?.reserved ?? 0) <= (s?.minStock ?? 0); }).length;

  return (
    <main className="shell">
      <section className="card wide">
        <div className="topbar"><div><div className="brand">Baskets4areason</div><h1>Beheer</h1></div><div className="actions"><a className="btn secondary" href="/">Webshop bekijken</a><a className="btn" href="/pos">Fysieke winkel / Kassa</a></div></div>
        <p className="muted">Ingelogd als {session?.email} ({session?.role}).</p>
        <a className="qp-dashboard" href="/admin/snel-productbeheer"><div><span className="qp-dashboard-kicker">PRODUCTBEHEER</span><strong>Snel productbeheer</strong><span>Voeg producten en foto’s toe en pas de voorraad direct aan.</span></div><span className="qp-dashboard-arrow">Open →</span></a>
        <div className="grid">
          <div className="tile"><strong>Gebruikers</strong>{users} personeelsaccount(s)</div>
          <div className="tile"><strong>BTW-tarieven</strong>{taxRates.map(t => `${t.percentage}%`).join(" · ") || "Seed uitvoeren"}</div>
          <a className="tile" href="/admin/products"><strong>Producten</strong>{products} product(en) · beheren →</a>
          <a className="tile" href="/admin/categories"><strong>Categorieën</strong>{categories} categorie(ën) · beheren →</a>
          <a className="tile" href="/admin/inventory"><strong>Voorraad</strong>{lowStock} variant(en) laag · beheren →</a>
          <a className="tile" href="/admin/orders"><strong>Bestellingen</strong>{orders} bestelling(en) · beheren →</a>
          <a className="tile" href="/admin/pos-sales"><strong>Kassaverkopen</strong>{posSales} verkoop/verkoop(en) · bekijken →</a><a className="tile" href="/admin/reports"><strong>Rapportering</strong>Omzet, BTW, bestsellers en voorraad →</a><a className="tile" href="/admin/klantenkaarten"><strong>Klantenkaarten</strong>Spaarpunten en digitale kaarten →</a><a className="tile" href="/admin/nieuwsbrief"><strong>Nieuwsbrief</strong>Abonnees, import en campagnes →</a><a className="tile" href="/admin/cadeaubonnen"><strong>Cadeaubonnen</strong>Saldo, geldigheid en historiek →</a><a className="tile" href="/admin/discounts"><strong>Kortingscodes</strong>Acties en promoties beheren →</a><a className="tile" href="/admin/settings"><strong>Afhalen & levering</strong>Leveringskost en zones beheren →</a><a className="tile" href="/admin/audit"><strong>Activiteitenlog</strong>Recente beheeracties bekijken →</a><a className="tile" href="/admin/billit"><strong>Billit facturatie</strong>Automatische facturen & synchronisatie →</a>{session?.role === "ADMIN" && <><a className="tile" href="/admin/sumup"><strong>SumUp Solo</strong>Betaalterminal koppelen →</a><a className="tile" href="/admin/users"><strong>Personeel & rechten</strong>Accounts en rollen beheren →</a><a className="tile" href="/admin/system"><strong>Systeemcontrole</strong>Live-readiness en configuratie →</a></>}
        </div>
      </section>
    </main>
  );
}
