import {readCart} from "@/lib/cart";
import {getCustomerSession} from "@/lib/customer-auth";
import {prisma} from "@/lib/db";
import {Gift,MapPin,Menu,Search,ShoppingBag,UserRound} from "lucide-react";
import StoreBrand from "@/components/StoreBrand";

function ShopSearch(){
 return <form className="lux-search" action="/producten" method="get" role="search"><input name="q" type="search" placeholder="Zoek in onze collectie" aria-label="Zoek een product"/><button type="submit" aria-label="Zoeken"><Search size={20}/></button></form>;
}

export default async function StoreHeader(){
 const [cart,customer,categories]=await Promise.all([
  readCart(),getCustomerSession(),
  prisma.category.findMany({where:{active:true},orderBy:[{sortOrder:"asc"},{name:"asc"}]})
 ]);
 const count=cart?.items.reduce((n,item)=>n+item.quantity,0)??0;
 const account=customer?"/account":"/account/login";
 const links=<><a href="/producten">Alle producten</a>{categories.map(c=><a href={"/producten?categorie="+encodeURIComponent(c.slug)} key={c.id}>{c.name}</a>)}<a href="/cadeaubon">Cadeaubonnen</a></>;
 return <>
  <div className="lux-announcement"><span><Gift size={15}/> Ontbijt- en geschenkmanden</span><span className="lux-announcement-location"><MapPin size={15}/> Afhalen in Zele</span></div>
  <header className="lux-header">
   <div className="lux-header-inner">
    <details className="lux-menu"><summary aria-label="Menu openen"><Menu size={25}/></summary><nav aria-label="Mobiel menu">{links}<a href="/klantenkaart">Klantenkaart</a><a href={account}>{customer?"Mijn account":"Inloggen"}</a></nav></details>
    <div className="lux-desktop-search"><ShopSearch/></div>
    <a className="lux-brand" href="/" aria-label="Baskets4areason home"><StoreBrand/></a>
    <div className="lux-actions">
     <a className="lux-loyalty-link" href="/klantenkaart" aria-label="Klantenkaart"><Gift size={22}/><span>Klantenkaart</span></a>
     <a href={account} aria-label="Mijn account"><UserRound size={23}/><span>{customer?"Mijn account":"Inloggen"}</span></a>
     <a className="lux-cart" href="/winkelmand" aria-label={`Winkelmand, ${count} artikelen`}><ShoppingBag size={24}/><b>{count}</b><span>Winkelmand</span></a>
    </div>
   </div>
   <div className="lux-mobile-search"><ShopSearch/></div>
   <nav className="lux-nav" aria-label="Productcategorieën">{links}</nav>
  </header>
 </>;
}
