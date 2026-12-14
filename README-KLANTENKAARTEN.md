# Digitale klantenkaarten Baskets4areason — Google Wallet + webkaart

Dit is een volledige update (inclusief de nieuwsbrief-herstelupdate, cadeaubonnen en fysieke kassa). Geen Apple Wallet en geen externe klantenkaartsoftware.

## 1. Eerst installeren
- Maak een back-up van de live database en huidige code. Bewaar bestaande geheime instellingen.
- `npm ci`, daarna met jouw migratieverbinding `npx prisma migrate deploy`. Nieuwe migratie: `20261214150000_loyalty`. De eerder uitstaande migraties worden zo ook toegepast. Nieuwe tabellen: LoyaltyCard, LoyaltyActivity, LoyaltySettings; bestaande Order en PosSale behouden hun data en krijgen optionele klantenkaartgegevens.
- Controleer de bestaande HTTPS `APP_URL` (of `NEXT_PUBLIC_APP_URL`), `RESEND_API_KEY`, `EMAIL_FROM` (optioneel NEWSLETTER_FROM, momenteel gebruikt voor beide marketing-/kaartmailafzenders). De kaartmail is transactioneel: geen automatische nieuwsbriefinschrijving.
- Deploy de versie en test eerst met een eigen adres en testdatabase. Kaart werkt alvast zonder Google-instellingen.

## 2. Werking
- Homepage → Mijn klantenkaart (/klantenkaart). Klant vraagt aan met naam en e-mailadres, bevestigt de eenmalige link (geldig één uur) en krijgt een persoonlijke webkaart. Opnieuw aanvragen met hetzelfde e-mailadres opent dezelfde bestaande kaart. Na bevestiging wordt ook een permanente persoonlijke kaartlink gemaild, zodat de klant deze in zijn inbox kan bewaren. Als die tweede mail mislukt blijft de webkaart beschikbaar en kan de klant opnieuw een link aanvragen. Een geblokkeerde kaart wordt nooit vanzelf geheractiveerd. Deel de inschrijfpagina met klanten, niet een persoonlijke kaartlink.
- Klant kan de persoonlijke webkaart als bladwijzer of snelkoppeling op het startscherm opslaan (Safari: Deel → Zet op beginscherm; Chrome: menu → Toevoegen aan startscherm). De bewaarde kaartlink blijft geldig; bescherm hem als een privésleutel. Er is geen aparte app of verplichte accountregistratie voor de kaart.
- Kaart met saldo, echte Code 128 barcode, handmatig te typen code en recente historie. Scannen in de kassa via het productzoekveld (Enter na scan) of het aparte klantenkaartveld. Het gaat om een optische barcode, niet NFC. Test of je bestaande scanner telefoonschermen kan lezen.
- Webshop: log in met hetzelfde e-mailadres en open de bevestigde webkaart. Kies 'Koppelen aan mijn webshopaccount'. Op volgende online aankopen wordt de gekoppelde kaart automatisch gebruikt. De kaart is vervolgens ook beschikbaar in Mijn account. Webshopbestellingen blijven het bestaande webshopaccount vereisen.
- Beheer → Klantenkaarten: instelbare regels (standaard € 1 = 1 punt, 100 punten = € 5 korting), aan/uit, kaart zoeken, punten handmatig corrigeren (met reden), blokkeren/reactiveren, recente puntenhistorie, Google Wallet bijwerken.
- Punten worden per verkoop naar beneden afgerond op de uiteindelijke winkelwarenprijs na korting (exclusief leverkost). Aankoop van een cadeaubon levert geen punten op, betalen met een cadeaubon voor winkelwaren wel. Eén beloning per aankoop; niet combineerbaar met andere kortingscodes of cadeaubonnen, wel punten sparen als met zo'n code wordt betaald. Punten worden pas toegekend na een geslaagde betaling. Bij online punteninwisseling wordt het saldo onmiddellijk gereserveerd; bij bevestigde mislukte/verlopen/geannuleerde Mollie-betaling komen die punten terug. Een onzekere/ongoing betaling houdt de punten gereserveerd totdat de provider de status bevestigt.
- Bij POS-retouren wordt het werkelijk betaalde, afgeprijsde bedrag gebruikt en worden eerder verdiende/verzilverde punten naar rato gecorrigeerd. Een negatief intern saldo kan voorkomen als verdiende punten al op een latere aankoop zijn gebruikt. De webkaart toont minimaal 0 beschikbare punten. Externe webshoprefunds vanuit Mollie zijn nog niet automatisch gekoppeld; corrigeer die via Beheer → Klantenkaarten (controleer zowel verdiende als gebruikte punten). Geen terugwerkende punten voor oude verkopen.
- De QR-/barcode is een identificatiemiddel, geen betaalkaart. Bevestig bij inwisseling dat de juiste klant de kaart toont; een overgenomen barcode is deelbaar. Geen Apple Wallet, NFC, pushcampagnes, automatische verjaardagspunten of tijdelijke multipliers in deze eerste versie.

## 3. Google Wallet activeren (optioneel, later mogelijk)
1. Open https://pay.google.com/business/console en maak een Google Wallet-uitgeversaccount aan.
2. Maak in de console een **loyalty card class** met jouw winkelnaam, logo (publieke HTTPS-afbeelding) en zwart/gouden kleuren. Bewaar de volledige class-ID (bijv. 123456789.baskets4areason). Vraag publicatierechten aan; testaccounts werken eerder in demo-modus.
3. In Google Cloud Console https://console.cloud.google.com/ activeer Google Wallet API, maak een serviceaccount en een JSON-sleutel aan. Autoriseer het serviceaccount als Developer voor je uitgeversaccount in de Wallet-console. Gebruik geen persoonlijke Google-credentials. Houd de private key geheim; roteer indien blootgesteld.
4. Stel bij je hostingprovider **server-side** in (geen NEXT_PUBLIC_-prefix):
   - GOOGLE_WALLET_ISSUER_ID = numerieke issuer-ID
   - GOOGLE_WALLET_CLASS_ID = volledige goedgekeurde loyalty class-ID
   - GOOGLE_WALLET_CLIENT_EMAIL = client_email uit de serviceaccount-JSON
   - GOOGLE_WALLET_PRIVATE_KEY = private_key uit de JSON, met echte regeleinden of letterlijke \n
   - APP_URL = publieke HTTPS-webshop-URL
5. Deploy opnieuw. Op de webkaart verschijnt de Google Wallet-optie zodra de configuratie aanwezig is. Bij het toevoegen wordt een individueel Google Wallet-object aangemaakt en een ondertekende save-link gemaakt. De punten en naam worden gedeeld met Google om de klantenkaart mogelijk te maken. De database blijft leidend. Wallet-updates lopen na de verkoop op de achtergrond; bij storing blijft de webkaart correct en kan de beheerder 'Wallet bijwerken' kiezen. Controleer in Google Wallet dat het object echt zichtbaar is. Geen automatische periodieke retries.
6. Pas je privacyinformatie aan voor het puntensysteem en Google Wallet. Verstrek de voorwaarden (puntwaarde, korting, wijziging en retourbeleid). Informeer klanten hun kaartlink privé te bewaren.

Officiële documentatie:
- https://developers.google.com/wallet/retail/loyalty-cards
- https://developers.google.com/wallet/retail/loyalty-cards/getting-started/auth/rest
- https://developers.google.com/wallet/retail/loyalty-cards/getting-started/request-publishing-access
- https://developers.google.com/wallet/retail/loyalty-cards/use-cases/create

## 4. Controle vóór productie
Test een eigen kaart: aanvraagmail, bevestiging, terugvinden op zelfde adres, opslaan op iPhone/Android, scanner, contant en kaart, korting en BTW-bon, retour, betaalde online bestelling en mislukte checkout, dubbele Mollie callback. Test Google Wallet op een geautoriseerd Android-testaccount. Controleer de testfactuur in Billit. Er zijn geen echte kaarten/mail/betalingen uitgegeven en geen productiegegevens gewijzigd in deze ontwikkelomgeving.

Automatisch: `npm run test:loyalty`, `npm run test:pos`, `npm run test:gift`, `npm run test:newsletter`, `npx tsc --noEmit` en SQL-migraties in lokale PGlite. Met echte Google Wallet-credentials en een toestel moet de end-to-end integratie nog getest worden.
