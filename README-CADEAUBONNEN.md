# Baskets4aReason — cadeaubonnenuitbreiding

Deze update bevat ook de eerdere kassaupdate met het numerieke toetsenbord en vrije verkoop.

## Functies

- **Fysieke winkel:** via 'Cadeaubon verkopen' in de kassa. Dit opent een afzonderlijke transactie in een nieuw tabblad, zodat een lopende kassamand niet verloren gaat. Kies een vrij bedrag (tussen € 1 en € 1.000), het e-mailadres en de betaalwijze; ontvang betaling en bevestig expliciet. De code wordt dan geactiveerd en gemaild.
- **Webshop:** via /cadeaubon, ook bereikbaar vanuit de navigatie. Een ingelogde klant koopt een cadeaubon met eigen bedrag. Activering gebeurt uitsluitend na verificatie van de Mollie-betaling. Een eerdere of lopende aankoop kan op deze pagina opgevolgd worden.
- **Verzilveren:** per verkoop of bestelling één cadeaubon. Kortingscodes zijn afzonderlijk. Code invoeren en toepassen in checkout of kassa. Het volledige productbedrag blijft zichtbaar, het cadeaubonsaldo is een betaalmiddel en het overige bedrag wordt met Mollie, kaart of cash betaald. Als het saldo alles dekt, is geen aanvullende betaling nodig.
- **Deels gebruiken:** het resterende saldo blijft voor volgende aankopen beschikbaar. Dezelfde cadeaubon werkt online en fysiek. Saldo wordt bij webshopbestelling gereserveerd, verbruikt bij betaling en vrijgegeven bij bevestigde mislukking, annulering of verval van de Mollie-betaling. Bij een onzekere betaalstatus blijft de waarde gereserveerd: hervat dezelfde bestaande betaling vanuit de orderstatuspagina. Maak geen tweede betaling en geef het saldo niet handmatig vrij.
- **Beheer:** /admin/cadeaubonnen. Zoeken op e-mail, naam of laatste vier tekens, filter op status, oorspronkelijke waarde, saldo, beschikbaar en gereserveerd bedrag, één jaar geldigheid, resterende dagen, gebruikshistoriek, e-mailstatus, e-mail opnieuw versturen, blokkeren/deblokkeren (ADMIN), CSV voor afstemming. Alleen ADMIN en MANAGER hebben toegang.
- **Retour fysieke winkel:** retourneert het cadeaubongedeelte eerst naar de oorspronkelijke cadeaubon (maximaal het daadwerkelijk gebruikte bedrag), daarna toont de UI hoeveel nog via de oorspronkelijke betaalwijze terugbetaald moet worden. Het systeem initieert geen echte cash- of kaartterugbetaling. Bij een verlopen of geblokkeerde cadeaubon stopt de automatische retour en moet de beheerder die afhandelen. Online refunds en terugbetaling van aangekochte cadeaubonnen zijn niet geautomatiseerd.
- De codes worden willekeurig gegenereerd. Het systeem bewaart een hash voor opzoeking en een versleutelde versie voor e-mail. In beheer wordt de code gemaskeerd. Geldigheid start bij bevestigde betaling; één kalenderjaar (een schrikkeldag wordt 28 februari).

## Installeren (eerst testomgeving)

1. Maak een back-up van de huidige code en Supabase-productiedatabase.
2. Pak het ZIP-bestand uit in een aparte map. Neem de broncode, package.json en package-lock.json over in het bestaande project. Bewaar bestaande .env-bestanden, hostingvariabelen en public/ (logo's, afbeeldingen). Het ontvangen bronarchief bevatte deze bestanden niet. Kopieer geen testgegevens of node_modules naar productie.
3. De nieuwe versie gebruikt Next.js 16.4.6 en Sharp 0.35.6 vanwege een bestaande beveiligingskwetsbaarheid. Controleer de Node.js-versie van de hosting; gebruik bij voorkeur Node.js 24 LTS.
4. Stel bij voorkeur een aparte, blijvende GIFT_CARD_SECRET in de serveromgeving in (minimaal 32 tekens). Genereer lokaal bijvoorbeeld met:

       node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

   Bewaar uitsluitend als servergeheim; nooit in Git, ZIP of een NEXT_PUBLIC-variable. Zonder deze variabele wordt de bestaande AUTH_SECRET gebruikt. Verander de gekozen sleutel niet zolang cadeaubonnen actief zijn; een sleutelverandering kan herverzending onmogelijk maken. Hash-gebaseerde verzilvering blijft werken.
5. Behoud de bestaande instellingen DATABASE_URL, DIRECT_URL, AUTH_SECRET, APP_URL, MOLLIE_API_KEY, RESEND_API_KEY, EMAIL_FROM. Gebruik Mollie-testgegevens en een veilige e-mailtestomgeving voor acceptatietests. Billit in testomgeving of uitgeschakeld. Configureer deze waarden niet publiek.
6. Installeer en controleer:

       npm ci
       npm run db:generate
       npm run test:gift
       npm run test:pos
       npx tsc --noEmit
       npm run preflight

7. **Nieuwe migratie vereist.** Voer de bestaande Prisma-migratieprocedure uit op de testdatabase, en pas na goedkeuring op productie:

       npm run db:migrate:deploy

   Nieuwe migratie: prisma/migrations/20261214092000_gift_cards/migration.sql. Deze maakt twee tabellen en benodigde velden aan; bestaande orders/verkopen krijgen cadeau-bedrag 0. RLS voor de nieuwe tabellen blijft ingeschakeld. Voer de SQL niet nogmaals handmatig uit als Prisma de migratie al heeft toegepast. Zet Data API niet aan en schakel RLS niet uit.
8. Bouw en deploy via jouw gebruikelijke provider: npm run build. Test eerst onderstaande scenario's met fictieve orders. De migratie vóór de nieuwe code uitvoeren (bestaande code blijft met de toegevoegde kolommen werken).

## Boekhouding / Billit

Dit ontwerp behandelt de bon als een vrij besteedbare multi-purpose voucher. De EU-regels onderscheiden vouchers afhankelijk van het moment waarop de BTW-behandeling bekend is; bij multi-purpose vouchers wordt de BTW op het daadwerkelijke product berekend. Laat de kwalificatie, de geldigheidstermijn en de boekhoudkundige verwerking voor je concrete Belgische situatie bevestigen door je boekhouder. Zie Richtlijn (EU) 2016/1065: https://eur-lex.europa.eu/legal-content/NL/TXT/?uri=CELEX%3A32016L1065.

De uitgifte van een cadeaubon wordt apart vastgelegd (kanaal, betaalwijze, bedrag, datum, saldo). Zij wordt niet als gewone productomzet geboekt en niet automatisch als factuur naar Billit gestuurd. Gebruik de cadeaubonnen-CSV voor afstemming. Bij een productverkoop blijft de productomzet en BTW volledig; Billit krijgt een opmerking met het gebruikte cadeaubonbedrag en het resterende betaalbedrag. Het bestaande Billit-schema is niet live gecontroleerd op een afzonderlijke boekhoudrekening voor vouchers: stem die integratie en eventuele terugbetalingen af voordat je live cadeaubonnen verkoopt. De gewone omzetrapportage toont verzilvering als afzonderlijke betaalwijze en telt de uitgifte niet nogmaals als productverkoop.

## Acceptatietest vóór productie

- Koop een bon van €50 in de fysieke winkel en controleer e-mail, saldo en vervaldatum.
- Koop online een bon met Mollie-testbetaling; controleer dat een open, mislukte of geannuleerde betaling hem niet activeert.
- Zorg dat de betaling geslaagd is: één kaart, één code, oorspronkelijk saldo €50. Herhaal de webhook: het saldo mag niet opnieuw naar €50 springen.
- Koop voor €30 met de code online zonder Mollie; saldo €20. Koop fysiek voor €25; controleer dat €20 uit de cadeaubon komt, €5 met cash of kaart.
- Test twee gelijktijdige checkouts met dezelfde code. Slechts het beschikbare saldo mag worden gereserveerd. Test mislukte betaling: reservering moet worden vrijgegeven.
- Test een gedeeltelijke terugbetaling in de kassa en controleer gebruikshistoriek en voorraad. Test geldige, opgebruikte, verlopen en geblokkeerde codes.
- Test e-mail in Resend, opnieuw sturen in beheer, Billit-testfactuur, export, echte iPad, bonprinter en betaalterminal.
- Controleer de webshopstatus na verlaten/terugkeren bij Mollie en hervat een lopende betaling vanuit de order- of cadeaubonstatuspagina.

## Verificatie

- Prisma-schema en migratie gevalideerd. Alle bestaande migraties en deze migratie uitgevoerd op een tijdelijke PGlite/PostgreSQL-testdatabase, inclusief balansconstraints en rolbeveiliging.
- 13 cadeaubon- en ordertests en 8 POS-tests met gesimuleerde transacties en betalingen geslaagd. Geen productiegegevens gewijzigd.
- TypeScript-controle en Next.js-productiecompilatie (compile-fase) met testconfiguratie; geen echte diensten gecontacteerd.
- Nog te doen: volledige production build/deploy met eigen Supabase testdatabase, echte Mollie-testbetaling, Resend, Billit, printer en visuele acceptatie op iPad. Geen productiecredentials of databaseverbinding ontvangen.
