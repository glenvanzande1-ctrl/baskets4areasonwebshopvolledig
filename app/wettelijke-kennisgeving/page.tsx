import ShopPolicyPage,{ContactDetails} from "@/components/ShopPolicyPage";
import {businessInfo as b} from "@/lib/shop-legal";
export const metadata={title:"Wettelijke kennisgeving | Baskets4areason"};
export default function Page(){
 return <ShopPolicyPage path="/wettelijke-kennisgeving">
 <h2>Uitbater van de webshop</h2>
 <div className="policy-details"><p><strong>{b.owner}</strong><br/>Handelsnaam: {b.name}<br/>Ondernemingsnummer: {b.enterpriseNumber}<br/>BTW-nummer: {b.vat}<br/>Land: België</p><ContactDetails registered/></div>
 <h2>Fysieke winkel</h2><ContactDetails/>
 <h2>Website en inhoud</h2><p>De webshop is bereikbaar via <a href={b.website}>webshop.baskets4areason.be</a>. De teksten, afbeeldingen, handelsnamen en logo's behoren toe aan hun respectieve rechthebbenden. Het gebruik ervan op deze website draagt geen eigendomsrechten over.</p>
 <h2>Voorwaarden en vragen</h2><p>Voor aankopen gelden de <a href="/algemene-voorwaarden">algemene voorwaarden</a>, aangevuld met het <a href="/terugbetalingsbeleid">terugbetalingsbeleid</a> en het <a href="/verzendbeleid">verzendbeleid</a>. Voor de verwerking van persoonsgegevens verwijzen we naar het <a href="/privacybeleid">privacybeleid</a>.</p>
 <p>Vragen of klachten over de webshop kun je rechtstreeks richten aan <a href={"mailto:"+b.email}>{b.email}</a>.</p>
 </ShopPolicyPage>;
}
