# E-mailtestmodus – Baskets4aReason

Deze update is bedoeld voor je **bestaande live project** (winkelbaskets), met de eerdere kassabon-per-mail-update. Je hoeft geen tweede Supabase-project, database of Vercel-project te maken.

## Installatie
1. Maak een back-up van je huidige broncode.
2. Pak de ZIP uit in je bestaande projectmap, bijvoorbeeld C:\Users\User\winkelbaskets. Behoud de mappenstructuur en vervang de meegeleverde bestanden. Laat je eigen .env, public, package.json en database staan.
3. De bestaande Resend-instellingen blijven gelden: RESEND_API_KEY, EMAIL_FROM en eventueel NEWSLETTER_FROM. Er is geen nieuwe variabele nodig. Laat APP_MODE ongewijzigd; zet het niet op test voor deze functie.
4. Eventueel lokaal controleren met npx tsc --noEmit en npm run build.
5. Commit de update en push naar je bestaande GitHub-repository zodat Vercel opnieuw bouwt. Als je een andere deploymethode gebruikt, voer je de gebruikelijke deploy uit.
6. Er zijn geen Prisma-migraties of nieuwe npm-pakketten nodig.

## Gebruik
1. Log in als beheerder (ADMIN).
2. Open Instellingen > E-mailtestmodus (direct: /admin/email-tests).
3. Zet Veilige testsessie aan. De schakelaar werkt uitsluitend op deze pagina; bij verlaten of herladen van het scherm begint hij weer uitgeschakeld. Er worden geen klant- of kassasessies omgezet.
4. Vul jouw eigen testadres in. Standaard wordt het adres van het ingelogde beheeraccount ingevuld.
5. Kies een type e-mail en klik op Testmail verzenden.
6. Controleer de inbox. Iedere testmail is afzonderlijk verzonden via Resend en krijgt [TEST] in het onderwerp. Een groene bevestiging betekent dat Resend de e-mail heeft geaccepteerd, niet dat deze zeker afgeleverd is; controleer ook je spammap of het Resend-dashboard.
7. Test bij Kassaticket de PDF-bijlage. Deze is gemarkeerd TESTTICKET - NIET GELDIG.
8. Schakel uit of sluit de pagina als je klaar bent.

## Veiligheid
- Deze testfunctie simuleert alleen de uitgaande e-mail, niet de echte checkout of kassa. De echte webshop en kassa werken normaal door.
- De server gebruikt dezelfde e-mailsjablonen als de echte mails, met fictieve gegevens. Er wordt geen bestelling, verkoop, klant, cadeaubon, nieuwsbriefinschrijving of klantenkaart aangemaakt.
- Er worden geen Mollie-, SumUp- of Billit-verzoeken uitgevoerd, geen voorraad of punten veranderd en geen omzet geregistreerd. De enige externe verzendactie is één e-mail via Resend. De bestaande verzendlimieten/tarieven van Resend zijn van toepassing.
- De testcode op de cadeaubon is ongeldig. Bevestigingslinks in nieuwsbrief- en klantenkaartmails zijn niet klikbaar en kunnen niets wijzigen.
- De testmail is alleen beschikbaar voor ADMIN; niet voor klanten, managers of kassiers. De server accepteert één geldig adres en alleen bekende e-mailtypes; geen zelfgeschreven HTML of cc/bcc.
- In de eventueel geïnstalleerde afzonderlijke testversie wordt het bestaande TEST_EMAIL_TO-adres gerespecteerd.
- Er is geen echte mail vanuit deze ontwikkelomgeving verzonden; test zelf één mail na deployment.

## Tests
De automatische controles omvatten de tien testtemplates, de PDF, admin-rechten, verzoekvalidatie, Resend-foutafhandeling, bestaande bestel-, nieuwsbrief-, klantenkaart- en bonlogica.
