# Product definitief verwijderen

## Installatie
Dit is een kleine vervolgupdate op Baskets4aReason-snel-productbeheer-update.zip.
Maak een back-up en pak de ZIP uit in de hoofdmap van het bestaande project
(waar package.json staat). Behoud de mapstructuur en overschrijf alleen de
bestanden uit het pakket. Laat .env en database-instellingen ongemoeid.
Er is geen nieuwe Prisma-migratie of extra afhankelijkheid nodig.

Start lokaal met `npm run dev`, meld je aan en ga naar Beheer → Snel productbeheer.
Selecteer het artikel via Wijzigen. Onderaan staat Product definitief
verwijderen. Klik op Product verwijderen en bevestig. Het bestaande uitgebreide
productformulier gebruikt dezelfde verbeterde verwijderfunctie.

## Wat verdwijnt?
Het product, alle varianten inclusief SKU/barcodes, fotoverwijzingen,
fysieke voorraad en voorraadmutaties, afgesloten reserveringen en nog
niet bestelde winkelmandregels. Eigen, niet-gedeelde fotobestanden worden
na succesvol verwijderen van de database ook uit Supabase Storage gewist.
Een fout bij het wissen van bestanden wordt getoond; de auditlog bevat de
betreffende opslagpaden voor eventuele manuele opruiming.

Oude bestellingen, betaalgegevens, kassabonnen en retourregels blijven
bewaard. De productkoppeling wordt losgekoppeld. Een daaropvolgende retour
kan niet meer automatisch terug op de voorraad van het verwijderde artikel.

Een product met actieve reserveringen, gereserveerde voorraad of een
openstaande bestelling (inclusief niet-betaalde en nog niet afgeronde
bestellingen) kan niet worden verwijderd. Rond deze eerst af of verberg het
product tijdelijk. Er zijn geen live producten verwijderd.

## Test voor livegang
Maak een verborgen testartikel met foto en beginvoorraad. Verwijder het,
controleer de productlijst, voorraadlijst en Supabase Storage, en controleer
of oude verkopen intact zijn. Probeer ook verwijderen van een testartikel
met een actieve reservering; dit moet een duidelijke foutmelding geven.
De compilatie, TypeScript, unit tests en lokale PostgreSQL-schema/FK-test
zijn geslaagd. Live Supabase Storage en echte bestellingen zijn niet getest.
