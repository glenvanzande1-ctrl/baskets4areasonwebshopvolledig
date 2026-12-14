# Baskets4aReason — kassa-update

> Dit is de handleiding van de vorige kassaversie. Voor de huidige uitbreiding is README-CADEAUBONNEN.md leidend; die vereist wel een nieuwe migratie.

## Wat is aangepast?
- Compacte zwart-gouden header en drie werkzones op laptop/iPad in liggende stand: producten en actieve verkoop, vrij bedrag, afrekenen.
- Numeriek toetsenbord met komma, 00, wissen en backspace. Voer een bedrag inclusief BTW in, kies een actief BTW-tarief en voeg desgewenst een omschrijving toe. Het tarief blijft geselecteerd voor het volgende vrije artikel binnen dezelfde verkoop.
- Vrije artikelen worden pas bij het afrekenen opgeslagen in PosSaleItem, zonder Product, ProductVariant, voorraadmutatie of webshopartikel aan te maken.
- De server valideert prijzen in gehele centen, BTW-tarieven, hoeveelheden en cashbetalingen. Bestaande barcodeproducten behouden de originele prijs- en voorraadverwerking.
- De kassabon, historiek, bestaande Billit-verkoopkoppeling en BTW-rapportage gebruiken de bestaande verkoopregels. Vrije items kunnen worden geretourneerd zonder voorraadterugplaatsing.
- Een onbekende barcode blijft een afzonderlijke workflow voor het aanmaken van een echt product.
- Een niet-toegevoegd vrij bedrag moet eerst worden toegevoegd of gewist voordat de verkoop wordt afgerond.

## Installatie
1. Maak voor de zekerheid een back-up van de bestaande broncode en database.
2. Pak deze ZIP uit in een aparte map. Voeg de gewijzigde bestanden toe aan het bestaande project volgens je normale deploymentprocedure. Overschrijf of verwijder geen bestaande .env-bestanden, public-map, logo's, foto's of productie-instellingen.
3. Voer lokaal of op je testomgeving uit: `npm ci`, `npm run db:generate`, `npm run test:pos`, `npx tsc --noEmit` en `npm run build`.
4. Deploy naar een testomgeving en verifieer daar de onderstaande handmatige scenario's voordat je in productie werkt.

Voor deze update is **geen nieuwe Prisma-migratie of SQL-opdracht nodig**. De bestaande kolom PosSaleItem.variantId is al optioneel. Bestaande producten die vroeger via vrije verkoop zijn aangemaakt blijven bestaan; niets is verwijderd.

## Handmatige acceptatietest (testomgeving)
- Voeg €7,85 toe met BTW 6% en €12,50 met BTW 21%, controleer totaal €20,35.
- Scan een bestaand voorraadproduct; controleer aantallen, totaal en voorraad.
- Test kaartbetaling en een cashbetaling met voldoende ontvangen geld; controleer wisselgeld.
- Controleer de bon en verkoophistoriek; vrije regels moeten geen nieuwe producten opleveren.
- Verwerk een retour van een vrij artikel: er mag geen voorraadmutatie worden gemaakt.
- Controleer de rapportage, de Billit-synchronisatie in de testomgeving en de Epson-bonprinter.
- Controleer het scherm op de echte iPad, in liggende en staande stand.

## Controle in deze update
De Prisma-client is gegenereerd. Automatische tests voor toetsenbord, centen, BTW, gemengde verkoop en afwijzing van ongeldige invoer zijn uitgevoerd met een gesimuleerde transactie; daarbij zijn geen echte verkopen aangemaakt. De kassacomponent is met fictieve gegevens server-side gerenderd. De productieomgeving, de echte iPad, de betaalterminal, printer en Billit zijn niet live getest. Het aangeleverde ZIP-archief bevatte geen public-map met de bestaande logo's; behoud die bestanden uit je werkende installatie.
