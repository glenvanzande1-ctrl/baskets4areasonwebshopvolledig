import ShopPolicyPage,{ContactDetails} from "@/components/ShopPolicyPage";
import {businessInfo as b} from "@/lib/shop-legal";
export const metadata={title:"Privacybeleid | Baskets4areason"};
export default function Page(){
 return <ShopPolicyPage path="/privacybeleid">
  <p>Dit beleid gaat over de verwerking van persoonsgegevens wanneer je de Baskets4areason-webshop gebruikt, in de winkel koopt, contact opneemt, je inschrijft voor de nieuwsbrief of een digitale klantenkaart gebruikt.</p>
  <h2>1. Verwerkingsverantwoordelijke</h2>
  <p>{b.owner}, handelend onder {b.name}, ondernemingsnummer {b.enterpriseNumber}, is het aanspreekpunt voor de verwerking van je persoonsgegevens.</p><div className="policy-details"><ContactDetails registered/></div>
  <h2>2. Gegevens en doeleinden</h2>
  <ul>
   <li><strong>Account en bestellingen:</strong> naam, e-mail, eventueel telefoonnummer, bezorgadres, bestelgegevens en wachtwoordhash worden gebruikt om je account te beheren, aankopen uit te voeren en je over de bestelling te informeren. De rechtsgrond is uitvoering van de overeenkomst of de stappen op jouw verzoek voorafgaand aan de overeenkomst.</li>
   <li><strong>Facturatie en betalingen:</strong> factuurgegevens, bedrijfsnaam, BTW-nummer, betalingsreferenties, bedrag en betaalstatus dienen voor betaling, boekhouding en wettelijke verplichtingen. Kaartgegevens en bankinloggegevens worden ingevoerd bij de betaalprovider, niet in de webshop.</li>
   <li><strong>Nieuwsbrief:</strong> e-mailadres, inschrijfstatus, toestemmingsgegevens en een eventueel toegekende kortingscode worden gebruikt om nieuws, acties en de welkomstkorting te versturen. De rechtsgrond voor marketing is je toestemming. Via iedere nieuwsbrief kun je je uitschrijven. Intrekking heeft geen gevolgen voor rechtmatige verwerking vóór intrekking.</li>
   <li><strong>Klantenkaart:</strong> naam, e-mail, kaartidentificatie en puntenhistoriek maken deelname aan het spaarprogramma mogelijk. Als je Google Wallet kiest, worden de gegevens die nodig zijn voor de digitale kaart doorgestuurd aan Google. Deelname is vrijwillig.</li>
   <li><strong>Klantenservice en beveiliging:</strong> correspondentie, technische loggegevens en betalings- of beveiligingsreferenties kunnen nodig zijn om vragen te behandelen, fraude te bestrijden en systemen te beveiligen. De rechtsgrond is de overeenkomst of ons gerechtvaardigd belang bij een veilige en betrouwbare dienstverlening.</li>
  </ul>
  <p>Je verstrekt gegevens doorgaans zelf, bijvoorbeeld bij registratie of aankoop. Als iemand je een digitale cadeaubon laat toesturen, kunnen je naam en e-mailadres afkomstig zijn van de gever en worden ze gebruikt om de cadeaubon te bezorgen. Newslettergegevens kunnen ook voortkomen uit een rechtmatige eerdere inschrijving die de winkel beheert. Verplichte gegevens zijn nodig voor de gekozen dienst; zonder deze gegevens kan die soms niet worden uitgevoerd. Een nieuwsbrief of klantenkaart is niet verplicht om te winkelen.</p>
  <h2>3. Wie kan gegevens ontvangen?</h2>
  <p>Gegevens kunnen, voor zover nodig voor de betreffende dienst, gedeeld worden met:</p>
  <ul><li>Steunende technologiepartners zoals Vercel (hosting) en Supabase (database en opslag).</li><li>Mollie voor webbetalingen en SumUp voor kaartbetalingen in de winkel.</li><li>Resend voor transactionele e-mails en nieuwsbrieven.</li><li>Billit en de boekhouder voor facturatie en boekhouding.</li><li>Google Wallet indien je kiest voor de digitale klantenkaart in Google Wallet.</li><li>Eventuele bezorgpartners en bevoegde overheden indien nodig voor levering of een wettelijke verplichting.</li></ul>
  <p>Betaal- en andere dienstverleners kunnen voor hun eigen wettelijke verplichtingen zelfstandig verantwoordelijk zijn. Bij gebruik van dienstverleners buiten de Europese Economische Ruimte gelden de doorgifteregels van de AVG. Je kunt ons vragen welke doorgiften plaatsvinden en welke waarborgen daarbij van toepassing zijn, waaronder waar van toepassing een adequaatheidsbesluit of standaardcontractbepalingen.</p>
  <h2>4. Hoe lang bewaren we gegevens?</h2>
  <p>We bepalen de bewaartermijn aan de hand van het doel: accountgegevens zolang het account en de dienstverlening relevant zijn; bestellingen en facturen gedurende de toepasselijke boekhoudkundige, fiscale en geschillenbewaartermijnen; nieuwsbriefgegevens zolang de toestemming geldt, aangevuld met gegevens die nodig zijn om uitschrijving te respecteren en toestemming te kunnen aantonen; klantenkaartgegevens zolang deelname en afhandeling daarvan noodzakelijk zijn; technische gegevens zolang nodig voor beveiliging en probleemoplossing. Je kunt ons verzoeken je gegevens te verwijderen wanneer ze niet meer noodzakelijk zijn, behoudens een wettelijke of andere geldige grond voor verdere bewaring.</p>
  <h2>5. Cookies en lokale opslag</h2>
  <ul>
   <li><strong>b4a_cart:</strong> eigen cookie voor het bewaren van de winkelmand, maximaal 30 dagen.</li>
   <li><strong>b4a_customer_session:</strong> eigen cookie voor je ingelogde klantenaccount, maximaal 30 dagen; uitloggen beëindigt de sessie.</li>
   <li><strong>Nieuwsbriefpop-up:</strong> in de browser kan een voorkeur worden bewaard om de pop-up na sluiten of inschrijven niet opnieuw te tonen. De sluitvoorkeur geldt voor de browsersessie. De inschrijfvoorkeur wordt lokaal bewaard in verband met de actie; je kunt die via je browserinstellingen verwijderen.</li>
  </ul>
  <p>Bij overgang naar een externe dienst zoals Mollie of Google Wallet gelden ook de privacy- en cookieverklaringen van die dienst. Voor eventuele niet-noodzakelijke opslag of tracking is voorafgaande toestemming vereist waar de wet dit verlangt. Je kunt cookies en lokale opslag via je browser verwijderen; de winkelmand of ingelogde sessie kan daardoor verloren gaan.</p>
  <h2>6. Jouw rechten</h2>
  <p>Onder de AVG kun je, afhankelijk van de omstandigheden, inzage, verbetering, verwijdering, beperking, gegevensoverdraagbaarheid of bezwaar tegen verwerking vragen. Je mag bezwaar maken tegen direct marketing en toestemming op ieder moment intrekken. Stuur je verzoek naar <a href={"mailto:"+b.email}>{b.email}</a>. We kunnen om een redelijke identiteitscontrole vragen om te voorkomen dat iemand anders je gegevens opvraagt.</p>
  <p>Je kunt ook terecht bij de Belgische <a href="https://www.gegevensbeschermingsautoriteit.be/burger/acties/klacht-indienen">Gegevensbeschermingsautoriteit</a> (Drukpersstraat 35, 1000 Brussel).</p>
  <h2>7. Wijzigingen</h2><p>Deze verklaring kan worden aangepast wanneer de dienstverlening of toepasselijke regels veranderen. De actuele versie staat op deze pagina.</p>
 </ShopPolicyPage>;
}
