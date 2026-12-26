import NewsletterSignup from "@/components/NewsletterSignup";
import StoreHeader from "@/components/StoreHeader";
import StoreFooter from "@/components/StoreFooter";
import StoreProductCard from "@/components/StoreProductCard";
import StoreHeroImage from "@/components/StoreHeroImage";
import {prisma} from "@/lib/db";
import {ArrowRight,Gift,HeartHandshake,MapPin,ShieldCheck} from "lucide-react";

export const dynamic="force-dynamic";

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
  <main className="lux-home">
   <section className="lux-hero">
    <div className="lux-hero-image"><StoreHeroImage fallback={products.find(p=>p.images[0]?.url)?.images[0]?.url}/></div>
    <div className="lux-hero-inner lux-container"><div className="lux-hero-copy">
     <h1>De kunst<br/>van het <em>geven.</em></h1>
     <p>Verfijnde ontbijtmanden en bijzondere geschenken, met aandacht samengesteld voor de momenten die ertoe doen.</p>
     <a className="lux-primary lux-hero-cta" href="/producten">Ontdek de collectie <ArrowRight size={19} strokeWidth={1.5}/></a>
    </div></div>
   </section>
   <div className="lux-container lux-services" aria-label="Onze service">
    <div><Gift size={23} strokeWidth={1.4}/><span>Met aandacht samengesteld</span></div><div><MapPin size={23} strokeWidth={1.4}/><span>Afhalen in Zele</span></div><div><ShieldCheck size={23} strokeWidth={1.4}/><span>Veilig betalen via Mollie</span></div>
   </div>
   {categories.length>0&&<section className="lux-container lux-section lux-collections">
    <div className="lux-section-heading"><h2>Ontdek onze collecties</h2><a href="/producten">Bekijk alle producten <ArrowRight size={17} strokeWidth={1.5}/></a></div>
    <div className="lux-category-grid">{categories.map(c=><a className="lux-category" href={"/producten?categorie="+encodeURIComponent(c.slug)} key={c.id}>
      <div className="lux-category-photo">{c.products[0]?.images[0]?.url?<img src={c.products[0].images[0].url} alt="" loading="lazy"/>:<div className="lux-no-photo"><Gift size={44} strokeWidth={1}/></div>}</div><span>{c.name}<ArrowRight size={20} strokeWidth={1.3}/></span>
    </a>)}</div>
   </section>}
   <section className="lux-product-section"><div className="lux-container lux-section">
    <div className="lux-section-heading"><h2>Nieuw in onze collectie</h2><a href="/producten?sort=new">Ontdek meer <ArrowRight size={17} strokeWidth={1.5}/></a></div>
    {products.length?<div className="lux-grid">
     {products.map(p=><StoreProductCard key={p.id} slug={p.slug} name={p.name} category={p.category?.name} image={p.images[0]?.url} imageAlt={p.images[0]?.altText} price={p.variants[0]?Number(p.variants[0].price).toFixed(2).replace(".",","):null}/>)}
    </div>:<p className="lux-empty">Onze collectie wordt binnenkort aangevuld.</p>}
   </div></section>
   <section className="lux-container lux-promo-grid">
    <div className="lux-promo lux-promo-gift">
     <div className="lux-gift-visual" aria-hidden="true"><div className="lux-gift-card"><span>BASKETS4AREASON</span><strong>Cadeaubon</strong><small>Een geschenk naar keuze</small></div></div>
     <div className="lux-promo-copy"><h2>Een gebaar dat altijd past.</h2><p>Geef de vrijheid om zelf iets bijzonders uit te kiezen.</p><a className="lux-primary" href="/cadeaubon">Ontdek de cadeaubon <ArrowRight size={18}/></a></div>
    </div>
    <div className="lux-promo lux-promo-loyalty"><HeartHandshake size={33} strokeWidth={1.15}/><h2>Bijzonder beloond.</h2><p>Spaar punten bij je aankopen in de winkel en online met jouw digitale klantenkaart.</p><a href="/klantenkaart">Mijn klantenkaart <ArrowRight size={18}/></a></div>
   </section>
   <NewsletterSignup/>
  </main>
  <StoreFooter/>
 </>;
}
