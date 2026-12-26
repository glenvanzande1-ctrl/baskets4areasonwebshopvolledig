import NewsletterSignup from "@/components/NewsletterSignup";
import StoreHeader from "@/components/StoreHeader";
import StoreFooter from "@/components/StoreFooter";
import StoreProductCard from "@/components/StoreProductCard";
import StoreHeroImage from "@/components/StoreHeroImage";
import {prisma} from "@/lib/db";
import {ArrowRight,Gift,HeartHandshake,MapPin,ShieldCheck} from "lucide-react";

export default async function StoreHome(){
 const [products,categories]=await Promise.all([
  prisma.product.findMany({
   where:{active:true,variants:{some:{active:true}}},
   include:{category:true,images:{orderBy:{sortOrder:"asc"},take:1},variants:{where:{active:true},orderBy:{price:"asc"},take:1}},
   orderBy:{createdAt:"desc"},take:8
  }),
  prisma.category.findMany({
   where:{active:true},include:{products:{where:{active:true,variants:{some:{active:true}}},include:{images:{orderBy:{sortOrder:"asc"},take:1}},take:1,orderBy:{createdAt:"desc"}}},
   orderBy:[{sortOrder:"asc"},{name:"asc"}],take:8
  })
 ]);
 return <>
  <StoreHeader/>
  <main className="boutique-home">
   <section className="boutique-hero boutique-container">
    <div className="boutique-hero-copy">
     <h1>Een mooi gebaar.<br/><em>Een heerlijk cadeau.</em></h1>
     <p>Van een verrassende ontbijtmand tot een persoonlijk geschenk. Ontdek onze collectie voor elk bijzonder moment.</p>
     <a className="boutique-primary" href="/producten">Ontdek de collectie <ArrowRight size={20}/></a>
     <a className="boutique-text-link" href="/cadeaubon">Liever zelf laten kiezen? Ontdek onze cadeaubonnen.</a>
    </div>
    <div className="boutique-hero-image"><StoreHeroImage fallback={products.find(p=>p.images[0]?.url)?.images[0]?.url}/></div>
   </section>
   <section className="boutique-container boutique-section">
    <div className="boutique-section-heading"><h2>Nieuw in de collectie</h2><a href="/producten">Alle producten <ArrowRight size={17}/></a></div>
    {products.length?<div className="boutique-grid">
     {products.map(p=><StoreProductCard key={p.id} slug={p.slug} name={p.name} category={p.category?.name} image={p.images[0]?.url} imageAlt={p.images[0]?.altText} price={p.variants[0]?Number(p.variants[0].price).toFixed(2).replace(".",","):null}/>)}
    </div>:<p className="boutique-empty">Onze collectie wordt binnenkort aangevuld.</p>}
   </section>
   {categories.length>0&&<section className="boutique-category-band"><div className="boutique-container boutique-section">
    <div className="boutique-section-heading"><h2>Shop per categorie</h2><a href="/producten">Bekijk de collectie <ArrowRight size={17}/></a></div>
    <div className="boutique-category-grid">{categories.map(c=><a className="boutique-category" href={"/producten?categorie="+encodeURIComponent(c.slug)} key={c.id}>
      <div className="boutique-category-photo">{c.products[0]?.images[0]?.url?<img src={c.products[0].images[0].url} alt="" loading="lazy"/>:<div className="boutique-no-photo"><Gift size={38} strokeWidth={1.2}/></div>}</div><span>{c.name}<ArrowRight size={17}/></span>
    </a>)}</div>
   </div></section>}
   <section className="boutique-container boutique-promo-grid">
    <a className="boutique-promo boutique-promo-gift" href="/cadeaubon"><Gift size={34} strokeWidth={1.5}/><h2>Een cadeau dat altijd past</h2><p>Laat de ontvanger zelf iets moois uitkiezen.</p><span>Ontdek de cadeaubon <ArrowRight size={18}/></span></a>
    <a className="boutique-promo boutique-promo-loyalty" href="/klantenkaart"><HeartHandshake size={34} strokeWidth={1.5}/><h2>Spaar voor je volgende cadeau</h2><p>Verzamel punten in de winkel en online met je digitale klantenkaart.</p><span>Mijn klantenkaart <ArrowRight size={18}/></span></a>
   </section>
   <NewsletterSignup/>
   <section className="boutique-container boutique-services" aria-label="Onze service">
    <div><MapPin size={25}/><span>Afhalen in Zele</span></div><div><Gift size={25}/><span>Met zorg samengesteld</span></div><div><HeartHandshake size={25}/><span>Persoonlijke service</span></div><div><ShieldCheck size={25}/><span>Veilig betalen via Mollie</span></div>
   </section>
  </main>
  <StoreFooter/>
 </>;
}
