import { requireAdminPage } from "@/lib/admin-page";
import { prisma } from "@/lib/db";
import {Search} from "lucide-react";
import {parseProductSearch,productSearchHref,matchingProductVariants,type ProductSearchParams} from "@/lib/admin-product-search";
import "./products-search.css";

// Dit overzicht mag niet als statische/cached pagina blijven hangen.
// Zo worden nieuw aangemaakte producten altijd meteen uit Supabase opgehaald.
export const dynamic = "force-dynamic";
export const revalidate = 0;

type ProductsPageProps = {
  searchParams?: Promise<ProductSearchParams>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  await requireAdminPage();
  
  const query = searchParams ? await searchParams : {};
  const filters = parseProductSearch(query);
  const [products,categories] = await Promise.all([
    prisma.product.findMany({
      where: filters.where,
      include: { category: true, variants: { include: { taxRate: true }, orderBy: { createdAt: "asc" } } },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    }),
    prisma.category.findMany({select:{id:true,name:true,active:true},orderBy:{name:"asc"}}),
  ]);
  const hasFilter=!!(filters.q||filters.category||filters.status);

  const message = query.created === "1"
    ? "Product succesvol aangemaakt."
    : query.saved === "1"
      ? "Product succesvol opgeslagen."
      : query.deleted === "1"
        ? "Product succesvol verwijderd."
        : null;

  return <main className="admin-shell"><section className="admin-card">
    <div className="topbar"><div><a className="back" href="/admin">← Beheer</a><h1>Producten</h1><p className="muted">Producten, varianten, barcode, prijs en BTW beheren.</p></div><div className="actions"><a className="btn" href="/admin/snel-productbeheer">Snel productbeheer</a><a className="btn secondary" href="/admin/products/new">+ Nieuw product</a></div></div>
    {message && <p className="success-box">✓ {message}</p>}
    {query.photoCleanup === "1" && <p className="error" role="alert">Het product is verwijderd, maar niet alle fotobestanden konden uit de opslag worden gewist. Contacteer de beheerder.</p>}
    <form className="product-list-search" action="/admin/products" method="get" role="search">
      <label className="product-list-search-query" htmlFor="product-query">Zoeken op product of variant
        <span className="product-list-search-input"><Search size={18} aria-hidden="true"/><input className="input" type="search" id="product-query" name="q" maxLength={150} placeholder="Productnaam, SKU, barcode, kleur, maat…" defaultValue={filters.q}/></span>
      </label>
      <label htmlFor="product-category">Categorie
        <select className="input" id="product-category" name="category" defaultValue={filters.category}>
          <option value="">Alle categorieën</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}{!c.active?" (verborgen webshop)":""}</option>)}
          {!!filters.category&&!categories.some(c=>c.id===filters.category)&&<option value={filters.category}>Onbekende categorie</option>}
        </select>
      </label>
      <label htmlFor="product-status">Status
        <select className="input" id="product-status" name="status" defaultValue={filters.status}><option value="">Alle statussen</option><option value="active">Actief</option><option value="hidden">Verborgen</option></select>
      </label>
      <div className="product-list-search-actions"><button className="btn" type="submit"><Search size={16} aria-hidden="true"/> Zoeken</button><a className="btn secondary" href="/admin/products">Wissen</a></div>
    </form>
    <p className="product-list-search-count" role="status"><strong>{products.length} {products.length===1?"product":"producten"}{hasFilter?" gevonden":""}</strong></p>
    <div className="table-wrap responsive-table"><table><thead><tr><th>Product</th><th>Categorie</th><th>Varianten</th><th>Prijs</th><th>Status</th><th></th></tr></thead><tbody>
      {products.length === 0 ? <tr><td colSpan={6} className="muted">{hasFilter?<>Geen producten gevonden. <a className="link" href="/admin/products">Wis de zoekfilters.</a></>:"Nog geen producten."}</td></tr> : products.map(p => {
        const prices = p.variants.map(v => Number(v.price));
        const matching=matchingProductVariants(p.variants,filters.q);
        const priceText = prices.length ? (Math.min(...prices) === Math.max(...prices) ? `€ ${Math.min(...prices).toFixed(2)}` : `€ ${Math.min(...prices).toFixed(2)} – € ${Math.max(...prices).toFixed(2)}`) : "—";
        return <tr key={p.id}><td data-label="Product"><strong>{p.name}</strong><div className="small muted">{p.slug}</div></td><td data-label="Categorie">{p.category?.name ?? "—"}{p.category?.active===false&&<div className="small muted">Verborgen in webshop</div>}</td><td data-label="Varianten">{p.variants.length}{matching.length>0&&<div className="product-list-variant-matches">{matching.slice(0,3).map(v=><div key={v.id}><strong>{[v.color,v.size,v.weightGrams? v.weightGrams+" g":null].filter(Boolean).join(" · ")||"Standaard"}</strong><small>SKU: {v.sku}{v.barcode?" · Barcode: "+v.barcode:""}</small></div>)}{matching.length>3&&<small>+ {matching.length-3} andere overeenkomsten</small>}</div>}</td><td data-label="Prijs">{priceText}</td><td data-label="Status"><span className={`badge ${p.active ? "ok" : "off"}`}>{p.active ? "Actief" : "Verborgen"}</span></td><td data-label="Actie"><a className="link" href={productSearchHref(filters,`/admin/products/${p.id}`)}>Wijzigen →</a></td></tr>
      })}
    </tbody></table></div>
  </section></main>;
}
