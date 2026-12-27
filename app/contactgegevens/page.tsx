import ShopPolicyPage,{ContactDetails} from "@/components/ShopPolicyPage";
import {businessInfo as b} from "@/lib/shop-legal";
export const metadata={title:"Contactgegevens | Baskets4areason"};
export default function Page(){
 return <ShopPolicyPage path="/contactgegevens">
  <p>Heb je een vraag over een product, een bestelling, een cadeaubon of je klantenkaart? We helpen je graag verder.</p>
  <h2>Winkel en afhaling</h2><div className="policy-details"><ContactDetails/></div>
  <p>Voor actuele openingsuren of een afspraak kun je ons bellen of mailen. Afhaling op een andere locatie is uitsluitend mogelijk als dit vooraf is afgesproken.</p>
  <h2>Contact bij een bestelling</h2><p>Vermeld indien mogelijk je bestelnummer wanneer je ons contacteert, zodat we je sneller kunnen helpen. Voor een retour of herroeping raadpleeg je het <a href="/terugbetalingsbeleid">terugbetalingsbeleid</a>.</p>
  <h2>Ondernemingsgegevens</h2><p>{b.owner}, handelend onder de naam {b.name}<br/>Ondernemingsnummer: {b.enterpriseNumber}<br/>BTW-nummer: {b.vat}<br/>Correspondentieadres: {b.registeredAddress}</p>
  <p>Meer informatie: <a href="https://baskets4areason.be/">baskets4areason.be</a>.</p>
 </ShopPolicyPage>;
}
