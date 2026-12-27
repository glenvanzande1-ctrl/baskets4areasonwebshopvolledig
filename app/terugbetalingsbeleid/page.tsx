import ShopPolicyPage from "@/components/ShopPolicyPage";
import {businessInfo as b} from "@/lib/shop-legal";
export const metadata={title:"Terugbetalingsbeleid | Baskets4areason"};
export default function Page(){
 return <ShopPolicyPage path="/terugbetalingsbeleid">
  <p>We willen dat je tevreden bent met je aankoop. Hieronder lees je hoe herroeping, retour en terugbetaling bij Baskets4areason werken.</p>
  <h2>1. Online aankopen door consumenten</h2>
  <p>Voor goederen die onder het wettelijke herroepingsrecht vallen, kun je binnen 14 kalenderdagen na ontvangst zonder opgave van reden laten weten dat je de overeenkomst herroept. Bij meerdere goederen uit één bestelling die apart geleverd worden, begint de termijn na ontvangst van het laatste goed.</p>
  <p>Mail een duidelijke verklaring naar <a href={"mailto:"+b.email}>{b.email}</a> of stuur ze schriftelijk naar {b.registeredAddress}. Vermeld zo mogelijk je bestelnummer en de betrokken artikelen. Je mag het modelformulier hieronder gebruiken, maar dat is niet verplicht. Een reden opgeven is evenmin verplicht.</p>
  <h2>2. Uitzonderingen</h2>
  <p>In de gevallen waarin de wet dit bepaalt, bestaat geen herroepingsrecht. Voor het assortiment van Baskets4areason kan dit onder meer gelden voor:</p>
  <ul><li>Verse ontbijtmanden, verse bereidingen en andere producten die snel bederven of een korte houdbaarheid hebben.</li><li>Artikelen die volgens jouw specificaties zijn vervaardigd of duidelijk gepersonaliseerd zijn.</li><li>Verzegelde goederen die om redenen van gezondheidsbescherming of hygiëne niet geschikt zijn om te worden teruggezonden wanneer de verzegeling na levering is verbroken.</li><li>Cateringdiensten waarvoor een bepaalde datum of periode van uitvoering is afgesproken.</li></ul>
  <p>Niet alle voeding of chocolade is automatisch uitgesloten: bepalend is of de wettelijke uitzondering voor het concrete product geldt. Je wettelijke rechten bij een beschadigd, foutief of niet-conform product blijven gelden. Voor digitale cadeaubonnen gelden de wettelijke rechten die op de concrete aankoop van toepassing zijn; het louter versturen van een code sluit herroeping niet automatisch uit.</p>
  <h2>3. Hoe stuur je een artikel terug?</h2>
  <p>Na je herroepingsmelding stuur je het betrokken artikel uiterlijk binnen de daaropvolgende 14 kalenderdagen terug of overhandig je het aan ons. Retouradres: Baskets4areason, {b.shopAddress}. Neem bij twijfel over de praktische terugzending contact met ons op; dit beperkt de wettelijke termijn niet.</p>
  <p>Bij gewone herroeping zijn de rechtstreekse kosten van de retourzending voor de consument, tenzij wij hebben toegezegd ze te dragen of de wet anders bepaalt. Bescherm de goederen tijdens het vervoer. Je mag goederen onderzoeken zoals in een winkel; een eventuele waardevermindering wegens verdergaand gebruik kan alleen worden aangerekend binnen de wettelijke grenzen.</p>
  <h2>4. Terugbetaling</h2>
  <p>Bij een geldige herroeping betalen we de ontvangen bedragen voor de herroepen aankoop terug, waaronder bij volledige herroeping de oorspronkelijke standaardleveringskosten. Eventuele toeslagen voor een duurdere leveringswijze die je zelf verkoos, hoeven niet te worden terugbetaald.</p>
  <p>Terugbetaling gebeurt uiterlijk binnen 14 kalenderdagen na ontvangst van je herroepingsmelding. Bij goederen mogen we wachten tot we de goederen terug hebben of tot je bewijst dat ze zijn teruggezonden, afhankelijk van welk moment eerst valt, tenzij we de goederen zelf ophalen. We gebruiken hetzelfde betaalmiddel als bij de oorspronkelijke aankoop, tenzij je uitdrukkelijk instemt met iets anders zonder kosten voor jou.</p>
  <h2>5. Verkeerde of beschadigde levering</h2>
  <p>Neem contact met ons op wanneer iets niet in orde is. Vermeld het bestelnummer en beschrijf het probleem; foto's kunnen helpen. Bij niet-conformiteit blijven de wettelijke garantierechten gelden en worden de kosten van een wettelijke oplossing niet op jou afgewenteld.</p>
  <h2>6. Fysieke winkel en zakelijke aankopen</h2>
  <p>Een aankoop die rechtstreeks in de fysieke winkel wordt gesloten, heeft niet automatisch hetzelfde herroepingsrecht als een online aankoop. Voor zakelijke aankopen geldt het consumentenherroepingsrecht evenmin. Andere overeengekomen retourafspraken en wettelijke rechten blijven van toepassing. Online bestellingen met afhaling in de winkel zijn niet automatisch uitgesloten van het herroepingsrecht.</p>
  <h2>7. Modelformulier voor herroeping</h2>
  <div className="policy-model">{`Aan: ${b.name}, ${b.registeredAddress}\nE-mail: ${b.email}\n\nIk deel u hierbij mee dat ik mijn overeenkomst betreffende de verkoop van de volgende goederen of levering van de volgende dienst herroep:\n\nBesteld op / ontvangen op:\nNaam consument(en):\nAdres consument(en):\nDatum:\nHandtekening (alleen indien op papier):`}</div>
 </ShopPolicyPage>;
}
