import {readCart} from "@/lib/cart";
import {getCustomerSession} from "@/lib/customer-auth";
import {prisma} from "@/lib/db";
import {Gift,MapPin,Menu,Search,ShoppingBag,UserRound} from "lucide-react";
import StoreBrand from "@/components/StoreBrand";

function ShopSearch(){
 return <form className="boutique-search" action="/producten" method="get" role="search"><input name="q" type="search" placeholder="Waar ben je naar op zoek?" aria-label="Zoek een product"/><button type="submit" aria-label="Zoeken"><Search size={20}/></button></form>;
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
  <div className="boutique-announcement"><span><Gift size={15}/> Cadeaus met zorg samengesteld</span><span className="boutique-announcement-location"><MapPin size={15}/> Afhalen in Zele</span></div>
  <header className="boutique-header">
   <div className="boutique-header-inner">
    <details className="boutique-menu"><summary aria-label="Menu openen"><Menu size={25}/></summary><nav aria-label="Mobiel menu">{links}<a href="/klantenkaart">Klantenkaart</a><a href={account}>{customer?"Mijn account":"Inloggen"}</a></nav></details>
    <div className="boutique-desktop-search"><ShopSearch/></div>
    <a className="boutique-brand" href="/" aria-label="Baskets4areason home"><StoreBrand/></a>
    <div className="boutique-actions">
     <a className="boutique-loyalty-link" href="/klantenkaart" aria-label="Klantenkaart"><Gift size={22}/><span>Klantenkaart</span></a>
     <a href={account} aria-label="Mijn account"><UserRound size={23}/><span>{customer?"Mijn account":"Inloggen"}</span></a>
     <a className="boutique-cart" href="/winkelmand" aria-label={`Winkelmand, ${count} artikelen`}><ShoppingBag size={24}/><b>{count}</b><span>Winkelmand</span></a>
    </div>
   </div>
   <div className="boutique-mobile-search"><ShopSearch/></div>
   <nav className="boutique-nav" aria-label="Productcategorieën">{links}</nav>
  </header>
 </>;
}
