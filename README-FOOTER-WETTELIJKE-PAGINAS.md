# Baskets4areason — footer, informatiepagina's en betaaliconen

## Installatie
Dit is een aanvullende update op de bestaande webshop (inclusief nieuwsbrief- en kortingsbonupdates).
1. Maak een back-up van de projectbestanden.
2. Pak de ZIP uit in de bestaande projectmap; behoud de mappenstructuur en overschrijf de overeenkomstige bestanden.
3. Voer `npm run build` uit en deploy opnieuw.
4. Geen nieuwe database-migratie, packages of .env-variabelen nodig.

## Resultaat
Onderaan de bestaande donkere footer staat een witte, compacte zone zoals in het voorbeeld, met kleine betalingslogo's, copyright en zes links:
- /privacybeleid
- /terugbetalingsbeleid
- /algemene-voorwaarden
- /verzendbeleid
- /contactgegevens
- /wettelijke-kennisgeving

De pagina's hebben de bestaande webshopstijl en zijn ook bruikbaar op mobiel. Footerlinks zijn ook toegevoegd aan de gewone klantenaccount-, checkout-, order- en cadeaubonpagina's. In de checkout en bij cadeaubonaankoop zijn links naar de voorwaarden toegevoegd, bij registratie/nieuwsbrief/klantenkaart een link naar het privacybeleid. De teksten in de kassa en het beheer blijven behouden.

## Betaalmethoden
De actieve online betaalmethoden worden alleen-lezen opgehaald uit je live Mollie-profiel, via GET /v2/methods. Mollie levert de officiële iconen. De webshop haalt de afbeeldingen op de server op, zodat bezoekers geen aparte externe afbeeldingsaanvraag hoeven te doen. Resultaten worden per serverinstantie maximaal 10 minuten in geheugen bewaard. Een kaartmethode kan door Mollie als algemeen kaartlogo worden aangeleverd. De daadwerkelijke beschikbaarheid kan afhangen van klant, bedrag en apparaat. Er wordt geen PayPal, Apple Pay of andere methode beloofd als die niet geactiveerd is.
In de testomgeving, bij een ontbrekende live key, of bij een API-storing verschijnt de tekst 'Veilig online betalen via Mollie' in plaats van onbevestigde logo's. Als alleen een afbeelding ontbreekt wordt de naam van die geactiveerde methode getoond. Er worden geen betalingen gestart.

## Inhoud en te controleren keuzes
- Op de openbare Baskets4areason-website stonden het ondernemingsnummer, winkeladres, correspondentieadres en contactgegevens. De naam Nathalie Van Zande is gebaseerd op openbare bedrijfsinformatie. Controleer ze bij de zaakvoerster en in KBO vóór publicatie. Centraal aanpasbaar in lib/shop-legal.ts.
- Retouradres: Zandberg 10, 9240 Zele. Als uitgangspunt draagt de consument de rechtstreekse kosten van een gewone retour, behoudens de wettelijke uitzonderingen. Bevestig het retouradres en de retourkostenregeling bij de zaakvoerster.
- Herroeping: 14 dagen voor in aanmerking komende online aankopen. Bederfelijke, bepaalde gepersonaliseerde en wettelijk uitgezonderde producten worden apart behandeld. Geen algemene uitsluiting van chocolade of voeding. Het modelformulier staat op de retourpagina.
- Verzendbeleid toont de actuele instelling uit StoreSettings (leveringsoptie, kosten, gratis drempel, postcodes, minimum). Er is geen vaste externe transporteur of niet-bevestigde levertijd verzonnen.
- Privacy is opgesteld rond de bestaande integraties: Mollie, SumUp, Supabase, Vercel, Resend, Billit, optioneel Google Wallet, klantenkaart en nieuwsbrief. Controleer daadwerkelijke bewaartermijnen, dataverwerkingsovereenkomsten, internationale doorgiften en extra tracking/cookies vóór publicatie; er is geen automatische AVG-wisfunctie bijgevoegd.
- Dit zijn inhoudelijke concepten voor deze webshop, geen garantie dat de hele winkel juridisch conform is. Laat de zaakvoerster de bedrijfsgegevens, praktische afspraken en juridische tekst nakijken.
- BELANGRIJK: volgens de FOD Economie-richtlijnen van 28 september 2026 is bij een online overeenkomst waarvoor herroeping mogelijk is een online herroepingsfunctie met ontvangstbevestiging nodig. De huidige update voegt informatie en het modelformulier toe, niet die afzonderlijke functie. Laat ook de overige koopinformatie bij de betaalstap en de bevestiging op duurzame drager, productinformatie voor voedingswaren, en de eventuele garantielabelverplichtingen beoordelen. De bestaande bestel- en betaalverwerking is niet herschreven.
- Controleer de echte Mollie-logo's na deployment. Tests gebruikten gesimuleerde profielen, geen daadwerkelijke betalingen.

## Geraadpleegde bronnen (27 december 2026)
- Contact en bedrijfsinformatie: https://baskets4areason.be/contact/ ; https://baskets4areason.be/algemene-voorwaarden/ ; https://amlcompany.com/fr-be/entreprises/0669664640-van-zande-nathalie (secundaire bron, officiële KBO-bevestiging nog nodig)
- FOD Economie: https://economie.fgov.be/nl/themas/verkoop/vormen-van-verkoop/verkoop-internet-e-commerce
- FOD richtlijnen e-commerce: https://economie.fgov.be/sites/default/files/Files/Entreprises/guidelines-informatieverplichtingen-in-het-kader-van-e-commerce.pdf
- Herroeping: https://economie.fgov.be/sites/default/files/Files/Ventes/Herroepingsrecht-verkoop-op-afstand.pdf
- Garantie: https://economie.fgov.be/sites/default/files/Files/Entreprises/guidance-garantie-nl.pdf
- AVG: https://eur-lex.europa.eu/eli/reg/2016/679/oj?locale=nl
- Cookies: https://www.gegevensbeschermingsautoriteit.be/professioneel/thema-s/internet/cookies
- Consumentenombudsdienst: https://consumentenombudsdienst.be/
- Mollie Methods API: https://docs.mollie.com/reference/list-methods ; https://docs.mollie.com/reference/get-method
