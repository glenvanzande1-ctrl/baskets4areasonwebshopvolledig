# Nieuwsbrieven — Baskets4areason

Deze ZIP bevat de volledige bijgewerkte webshop, inclusief de bestaande kassa- en cadeaubonmodule. Er is niets op productie uitgerold.

## Installatie
1. Maak eerst een backup van Supabase en de bestaande broncode. Neem de nieuwe bestanden over in je bestaande project; behoud je eigen geheime environment-variabelen.
2. Installeer dependencies: `npm ci`.
3. Configureer DATABASE_URL en DIRECT_URL zoals in de bestaande installatie. Voer eerst `npx prisma migrate deploy` uit via een beveiligde omgeving met database-eigenaar/migratierechten (DIRECT_URL). Dit past ook eventueel nog niet uitgevoerde eerdere migraties toe. Nieuwe migratie: `20261214120000_newsletter`.
4. Stel in je hostingomgeving `RESEND_API_KEY`, `EMAIL_FROM` en `APP_URL` (de exacte publieke HTTPS-webshop-URL) in. Gebruik een geverifieerd afzenderdomein bij Resend. Optioneel: `NEWSLETTER_FROM` voor een aparte geverifieerde nieuwsbriefafzender. De sleutels blijven server-side; zet ze nooit in NEXT_PUBLIC_*.
5. Bouw en deploy de webshop zoals voorheen. Mollie-configuratie hoeft niet gewijzigd te worden.

## Gebruik
- Homepage: inschrijven met een expliciete toestemmingscheckbox. Bevestigen via een eenmalige link (48 uur geldig), pas daarna is het adres actief. Bij bestaande actieve adressen gaat geen nieuwe mail uit.
- Beheer → Nieuwsbrief → Abonnees: filter op status/e-mail, handmatig toevoegen of CSV/tekst importeren. Voorbeeld CSV:
  ```csv
  email;naam
  klant@example.com;Klant
  ```
  Exporteer .xlsx eerst als CSV UTF-8. Maximaal 2.000 adressen en 500 KB per import. Alleen adressen waarvoor aantoonbare toestemming bestaat importeren. Bestaande adressen (ook uitgeschreven en onbevestigde) worden niet geheractiveerd. Geen automatische import van webshopklanten.
- Maak een nieuwsbrief: onderwerp, titel, tekst, optionele HTTPS-afbeelding en knop/link. Bekijk het voorbeeld, bewaar het concept of stuur een testmail naar het ingelogde beheerdersadres. Klik op Verzenden en bevestig het aantal.
- Iedere nieuwsbrief heeft een zichtbare uitschrijflink en standaard one-click unsubscribe headers. Adressen worden per ontvanger verzonden (geen gedeelde To/CC).
- Verzending: max. 5.000 actieve abonnees per campagne, in batches van 25 via Resend. Laat het beheerscherm geopend tijdens verzending. Een onderbroken campagne kun je via Historiek hervatten. Bij een onzekere uitkomst wordt een batch niet automatisch herhaald om dubbele mails te vermijden. Controleer die in Resend. “Geaccepteerd” is niet hetzelfde als afgeleverd; open/click/bounce statistieken zijn niet geïntegreerd. Resend-limieten en kosten zijn afhankelijk van het account; dit gebruikt dezelfde API als de andere mails. Begin met een kleine lijst waarvoor je toestemming hebt.
- Bescherm de database en de nieuwsbriefgegevens; toegang is beperkt tot ADMIN/MANAGER. Bij publieke inschrijving geldt een korte afkoelperiode per adres en maximaal 100 recente bevestigingsaanvragen per uur voor de hele webshop. Bij veel verkeer kan een extra botbeveiliging nodig zijn.

## Test voor productie
Gebruik een testdatabase en geverifieerde eigen testadressen. Controleer: inschrijving en bevestiging; uitschrijven via de link; import met dubbele/uitgeschreven adressen; testmail; kleine campagne; hervatten na onderbreking. Pas privacyinformatie aan zodat het gebruik van adressen en de verzenddienst duidelijk is. De module heeft geen automatische verwerking van bounces of klachten, en vervangt geen volledige privacy- of marketingcompliancecontrole.

Automatische controles: `npm run test:newsletter`, `npm run test:pos`, `npm run test:gift`, `npx tsc --noEmit`, `npx prisma validate`. De SQL-migraties zijn op een lokale tijdelijke PostgreSQL-compatibele PGlite-database getest, inclusief RLS. Er zijn geen echte nieuwsbrieven verzonden en geen live Supabase-gegevens gewijzigd.

## Problemen bij inschrijven (herstelupdate)
Beheer → Systeemcontrole toont nu afzonderlijke nieuwsbriefchecks. De homepage en de serverlogs geven een veilige foutcode: NL-DB (database/migratie), NL-CONFIG (afzender, Resend-sleutel of URL), NL-MAIL (mailprovider), NL-WAIT (tijdelijke limiet). Serverlogs bevatten de relevante configuratienaam, Prisma-code of HTTP-status, nooit het e-mailadres of de API-sleutel in de nieuwe nieuwsbriefdiagnose. Bij een geweigerde mail blijft de beveiligde inschrijving onbevestigd; probeer na maximaal 15 minuten opnieuw. Een onzekere netwerkuitkomst behoudt de bevestigingslink voor het geval de mail toch verstuurd is. Deze herstelupdate gebruikt dezelfde migratie als de vorige nieuwsbriefversie en vereist geen nieuwe databasewijziging als die reeds is uitgevoerd.
