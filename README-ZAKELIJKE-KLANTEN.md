# Baskets4aReason – zakelijke klanten (webshop + kassa + Billit)

## Installatie
Dit is een updatepakket voor de bestaande winkelbaskets-projectmap met alle eerdere updates t/m 26 december 2026. Maak eerst een back-up van broncode en database. Pak de ZIP uit in de projecthoofdmap (naast package.json); de mappenstructuur moet behouden blijven. Behoud .env, public, alle bestaande foto's en secrets. Het pakket bevat alleen gewijzigde/nieuwe bronbestanden en tests. Geen nieuwe npm-pakketten.

Voer in PowerShell, met je bestaande migratieverbinding naar de juiste database, uit:

    npx prisma generate
    npx prisma migrate deploy
    npx tsc --noEmit

De nieuwe migratie 20261227120000_business_customers voegt drie nullable JSONB-kolommen toe aan Customer, Order en PosSale. Er worden geen bestaande records verwijderd of gewijzigd. Oude aankopen blijven particulier zoals voorheen. Stop als een migratie faalt; gebruik nooit prisma migrate reset op productie. Publiceer vervolgens via je gebruikelijke Git/Vercel-workflow.

## Mijn account
- Klant kan voornaam, achternaam, e-mailadres en telefoonnummer bewerken. Voor een wijziging van het login-e-mailadres moet het huidige wachtwoord worden ingevuld. Bestaande klantenkaart blijft gekoppeld aan hetzelfde account; haar geverifieerde kaartmailadres verandert niet automatisch.
- Vink 'Ik ben een zakelijke klant' aan: bedrijfsnaam, BTW-nummer, volledig factuuradres (incl. landcode) en facturatie-e-mailadres. Sla de gegevens op. Uitschakelen verwijdert de zakelijke profielgegevens, niet historische facturen.
- In checkout staat 'Zakelijke aankoop (factuur op bedrijfsnaam)' standaard aan voor een opgeslagen zakelijk profiel; je kan voor één bestelling particulier kiezen of de facturatiegegevens aanpassen. Checkoutwijzigingen gelden alleen voor die aankoop; profielgegevens wijzigen via Mijn account.
- Leveradres is onafhankelijk van factuuradres. Gegevens worden vóór betalingsstart gevalideerd en opgeslagen bij de bestelling. Latere profielwijzigingen veranderen bestaande facturen niet.

## Fysieke kassa
- Bij Afrekenen: vink 'Zakelijke klant / factuur' aan. Dezelfde bedrijfsgegevens worden zichtbaar. Zonder vinkje werkt de particuliere kassa zoals voorheen.
- Vul bedrijfsnaam, BTW-nummer, adres en facturatie-e-mailadres in. Pas na geldige gegevens wordt de verkoop gestart, ook voor SumUp Solo, cash en cadeaubon(verzilvering).
- Bij SumUp worden de gegevens bewaard bij de gereserveerde verkoop (quote) en overgenomen bij de bevestigde betaling; bij een onzekere betaling worden geen nieuwe gegevens of tweede betaling gestart.
- Bij een nieuwe verkoop of mand wissen verdwijnen de ingevulde gegevens.
- Bedrijfsnaam en BTW-nummer zijn zichtbaar in beheer en op het fysieke/PDF-kassaticket. Een kassaticket is niet de Billit-factuur.

## Billit
Na een definitief afgeronde normale productverkoop (ook met een cadeaubon als betaalmiddel) gebruikt de bestaande synchronisatie de opgeslagen bedrijfsgegevens: Customer.Name, VATNumber, Email, InvoiceAddress, stabiel klantnummer per BTW-nummer, eventueel apart DeliveryAddress. De orderregels, BTW-tarieven, bedragen en betaalstatus blijven in de bestaande factuurworkflow. De bestaande particuliere facturatie blijft ongewijzigd.

De Belgische BTW-nummers worden lokaal genormaliseerd en op checksum gecontroleerd; andere landcodes krijgen alleen een basisformaatcontrole. Geen live VIES-/KBO-controle, automatische btw-verlegging of aparte grensoverschrijdende btw-logica. De bestaande BTW-tarieven blijven behouden. De afzonderlijke verkoop/uitgifte van cadeaubonnen verandert niet.

Dit maakt het verkoopdocument in Billit aan via de bestaande /v1/orders-koppeling. Het activeert geen automatische Peppol-verzending of afzonderlijke factuurmail aan de zakelijke klant. Controleer in Billit of factuur en gewenste verzending correct zijn. Bij een fout blijft de betaling geldig en kan de beheerder de bestaande Billit-synchronisatie opvolgen/opnieuw proberen via Beheer → Billit. Geen wijziging van API-keys vereist. In APP_MODE=test blijft Billit geblokkeerd.

Billit documentatie: https://docs.billit.be/reference/order-1

## Testen voor livegang
1. Gebruik een aparte testdatabase; controleer dat een oud particulier account en oude verkoop nog werken.
2. Wijzig een accountnaam/telefoon, wijzig eventueel e-mail met huidig wachtwoord. Maak het zakelijk en controleer ongeldige BTW-nummers; sla geldige gegevens op.
3. Plaats een testbestelling met afhaling en een met levering naar een ander adres; controleer snapshot. Wissel naar particulier en herhaal.
4. Test kassaverkoop zakelijk en particulier (cash en kaart); test ook SumUp met je eigen sandbox/testprocedure. Test een geweigerde betaling: geen factuur.
5. Test de Billit-integratie met een gecontroleerde Billit-sandboxinstallatie (BILLIT_ENV=sandbox, uitsluitend sandbox API-key/PartyID, aparte testdatabase; APP_MODE=test blokkeert Billit). Controleer bedrijfsnaam, BTW, factuuradres, leveradres, BTW-bedragen en unieke factuurnummers. Stuur geen testfacturen via productie of Peppol.
6. Ga pas live nadat dit gecontroleerd is. Er zijn vanuit deze ontwikkelomgeving geen echte betalingen, facturen of mails verstuurd.

Lokaal zijn de validatie, accountbeveiliging, snapshots, SumUp-afhandeling en Billit-payload met gesimuleerde diensten getest. Prisma-schema en additieve SQL-migratie zijn lokaal gecontroleerd. De live database, echte betaalterminal en Billit-account zijn niet gebruikt.

Testcommando:
    node --import tsx --test scripts/business-customers.test.ts scripts/business-billit.test.ts scripts/business-profile.test.ts scripts/business-sumup.test.ts scripts/pos-sale.test.ts scripts/gift-order.test.ts scripts/account-loyalty-render.test.ts scripts/sumup.test.ts
