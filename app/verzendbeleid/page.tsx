import ShopPolicyPage from "@/components/ShopPolicyPage";
import {businessInfo as b} from "@/lib/shop-legal";
import {prisma} from "@/lib/db";
import {postalCodes} from "@/lib/store-settings";
export const metadata={title:"Verzendbeleid | Baskets4areason"};
const euro=(n:unknown)=>new Intl.NumberFormat("nl-BE",{style:"currency",currency:"EUR"}).format(Number(n));
export default async function Page(){
 // Use the current shop settings, without changing any record.
 const s=await prisma.storeSettings.findUnique({where:{id:"default"}}).catch(()=>null);
 const codes=s?postalCodes(s.deliveryPostalCodes):[];
 return <ShopPolicyPage path="/verzendbeleid">
  <p>Bij Baskets4areason kan je afhankelijk van de huidige webshopinstellingen afhalen of een regionale levering kiezen. De mogelijkheden die op je bestelling van toepassing zijn, worden tijdens het afrekenen getoond.</p>
  <h2>1. Afhalen in de winkel</h2>
  <p>{s?.pickupEnabled===false?"Afhalen via deze webshop is momenteel niet beschikbaar.":"Je kunt je bestelling afhalen wanneer deze optie bij het afrekenen beschikbaar is."} Afhalen is kosteloos. Je ontvangt bericht zodra je bestelling klaarstaat. Winkeladres: {b.shopAddress}. Afhaling op een andere locatie is alleen mogelijk na een afzonderlijke afspraak.</p>
  <h2>2. Regionale levering</h2>
  {s?.deliveryEnabled?<div className="policy-details">
    <p>Regionale levering is momenteel ingeschakeld.</p>
    <p><strong>Leverkost:</strong> {euro(s.deliveryFee)} inclusief BTW.</p>
    {s.freeDeliveryFrom!==null&&Number(s.freeDeliveryFrom)>0&&<p><strong>Gratis levering:</strong> vanaf {euro(s.freeDeliveryFrom)} aan productwaarde na korting.</p>}
    {codes.length>0?<p><strong>Postcodes:</strong> {codes.join(", ")}.</p>:<p>De webshop heeft momenteel geen specifieke postcodebeperking ingesteld. Neem bij twijfel over je adres contact met ons op.</p>}
  </div>:<p>{s?"Regionale levering is momenteel niet ingeschakeld in de webshop.":"De actuele leveringsopties konden niet worden opgehaald."} Controleer de beschikbare leveringsopties tijdens het afrekenen of neem contact op.</p>}
  {s?.minimumOrderAmount!==null&&s?.minimumOrderAmount!==undefined&&Number(s.minimumOrderAmount)>0&&<p>Het momenteel ingestelde minimum bestelbedrag is {euro(s.minimumOrderAmount)} aan productwaarde vóór korting.</p>}
  <p>Een eventuele korting kan invloed hebben op de drempel voor gratis levering. De uiteindelijk toepasselijke kosten worden vóór de betaling berekend. Verzending naar andere landen of via een andere vervoerder wordt niet als standaardoptie beloofd wanneer die niet in de checkout beschikbaar is.</p>
  <h2>3. Termijn en bezorging</h2><p>De lever- of afhaaltermijn hangt af van beschikbaarheid en het soort product. Een specifiek afgesproken datum of tijdstip nemen we als uitgangspunt. Als er geen andere leveringstermijn is overeengekomen, leveren we bij consumentenkoop zonder onnodige vertraging en uiterlijk binnen 30 dagen na het sluiten van de overeenkomst. Bij een vertraging blijven je wettelijke rechten van toepassing. Neem bij verse bereidingen of een bestelling voor een specifieke gelegenheid vooraf contact op om de mogelijkheid te laten bevestigen.</p>
  <h2>4. Adres of leveringsprobleem</h2><p>Controleer het adres bij aankoop. Als het onjuist is of je bestelling niet aankomt, contacteer ons via <a href={"mailto:"+b.email}>{b.email}</a> met je bestelnummer. We bekijken samen de passende oplossing, zonder afbreuk te doen aan je wettelijke rechten. Voor retouren en terugbetalingen lees je het <a href="/terugbetalingsbeleid">terugbetalingsbeleid</a>.</p>
 </ShopPolicyPage>;
}
