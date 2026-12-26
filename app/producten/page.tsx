import StoreHeader from "@/components/StoreHeader";
import StoreFooter from "@/components/StoreFooter";
import StoreProductCard from "@/components/StoreProductCard";
import {prisma} from "@/lib/db";

export const dynamic="force-dynamic";
export default async function ProductsPage({searchParams}:{searchParams:Promise<{categorie?:string|string[];q?:string|string[];sort?:string|string[]}>}){
 const params=await searchParams;
 const categorie=typeof params.categorie==="string"?params.categorie:undefined;
 const query=typeof params.q==="string"?params.q.trim():undefined;
 const sort=typeof params.sort==="string"?params.sort:"";
 const [categories,products]=await Promise.all([
  prisma.category.findMany({where:{active:true},orderBy:[{sortOrder:"asc"},{name:"asc"}]}),
  prisma.product.findMany({
   where:{active:true,...(categorie?{category:{slug:categorie}}:{}),...(query?{OR:[{name:{contains:query,mode:"insensitive"}},{description:{contains:query,mode:"insensitive"}}]}:{}),variants:{some:{active:true}}},
   include:{category:true,images:{orderBy:{sortOrder:"asc"},take:1},variants:{where:{active:true},orderBy:{price:"asc"},take:1}},
   orderBy:sort==="new"?{createdAt:"desc"}:{name:"asc"}
  })
 ]);
 const current=categories.find(c=>c.slug===categorie);
 const entries=sort==="price-asc"||sort==="price-desc"?[...products].sort((a,b)=>(Number(a.variants[0]?.price??0)-Number(b.variants[0]?.price??0))*(sort==="price-asc"?1:-1)):products;
 function categoryHref(slug?:string){
  const next=new URLSearchParams();if(slug)next.set("categorie",slug);if(query)next.set("q",query);if(sort)next.set("sort",sort);return "/producten"+(next.size?"?"+next.toString():"");
 }
 return <>
  <StoreHeader/>
  <main className="boutique-catalog boutique-container">
   <div className="boutique-breadcrumb"><a href="/">Home</a><span>/</span><span>{current?.name??"Collectie"}</span></div>
   <header className="boutique-catalog-heading"><h1>{query?`Zoeken naar “${query}”`:current?.name??"Onze collectie"}</h1><p>{current&&!query?`Ontdek de collectie ${current.name}.`:"Vind iets moois voor elk bijzonder moment."}</p></header>
   <div className="boutique-catalog-layout">
    <aside className="boutique-filter"><h2>Categorieën</h2><nav aria-label="Filter op categorie"><a aria-current={!categorie?"page":undefined} href={categoryHref()}>Alle producten</a>{categories.map(c=><a aria-current={categorie===c.slug?"page":undefined} href={categoryHref(c.slug)} key={c.id}>{c.name}</a>)}</nav></aside>
    <section className="boutique-results">
     <div className="boutique-results-toolbar"><span>{`${entries.length} product${entries.length===1?"":"en"}`}</span><form action="/producten" method="get">{categorie&&<input type="hidden" name="categorie" value={categorie}/>}
      {query&&<input type="hidden" name="q" value={query}/>}<label htmlFor="boutique-sort">Sorteer op</label><select id="boutique-sort" name="sort" defaultValue={["new","price-asc","price-desc"].includes(sort)?sort:"name"}><option value="name">Naam A–Z</option><option value="new">Nieuwste eerst</option><option value="price-asc">Prijs laag–hoog</option><option value="price-desc">Prijs hoog–laag</option></select><button type="submit">Toepassen</button></form></div>
     {entries.length?<div className="boutique-grid boutique-catalog-grid">{entries.map(p=><StoreProductCard key={p.id} slug={p.slug} name={p.name} category={p.category?.name} image={p.images[0]?.url} imageAlt={p.images[0]?.altText} price={p.variants[0]?Number(p.variants[0].price).toFixed(2).replace(".",","):null}/>)}</div>:<div className="boutique-empty"><h2>Geen producten gevonden</h2><p>Probeer een andere zoekterm of categorie.</p><a className="boutique-primary" href="/producten">Bekijk alle producten</a></div>}
    </section>
   </div>
  </main>
  <StoreFooter/>
 </>;
}
