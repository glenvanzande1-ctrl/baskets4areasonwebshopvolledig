# Baskets4aReason — witte productfoto's

De beige stroken kwamen van de automatische vierkante afbeeldingnormalisatie,
niet van de productpagina. De browser en de server vullen nieuwe uploads nu
aan met zuiver wit (#ffffff). Bestaande productfoto's worden niet door de
installatie gewijzigd.

## Installatie
Pak het updatearchief uit in de hoofdmap van winkelbaskets (naast package.json).
Vervang de drie bestaande bestanden en voeg de nieuwe bestanden toe. Behoud
de overige bestanden, je public-map en .env.

## Bestaande foto's nakijken en herstellen
Gebruik PowerShell in de hoofdmap van winkelbaskets. Zorg dat je eigen .env
naar de juiste Supabase-omgeving verwijst, met de bestaande DATABASE_URL,
DIRECT_URL, SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY. Maak een databaseback-up
voordat je bestanden in productie wijzigt.

Controleer eerst zonder wijzigingen:
    node --import tsx scripts/white-product-photos.ts

Controleer het aantal kandidaten. Als dit klopt, voer het herstel uit:
    node --import tsx scripts/white-product-photos.ts --apply

Het script herkent alleen gelijkmatige, bijna symmetrische stroken in de oude
beige kleur op beheerde vierkante 1400x1400 WebP-bestanden. Bij twijfel wordt
een foto niet gewijzigd. De overige gedecodeerde pixels blijven lossless
behouden. Voor elke herstelbare foto wordt een nieuw bestand geüpload en de
bestaande fotorecord bijgewerkt met de nieuwe URL. De oude bestanden blijven
in Supabase staan; het script toont de oude en nieuwe paden. Bewaar dit log.
De nieuwe URL voorkomt dat een oude cache de beige versie blijft tonen.
Een foto met een afwijkende kleur of compressierand kan handmatig opnieuw
worden geüpload vanaf het originele bestand.

Publiceer de aangepaste bestanden via je gebruikelijke Git/Vercel-workflow.
De productgalerij, miniaturen, winkelkaarten en bestaande hero blijven
ongewijzigd. Geen Prisma-migratie of nieuw npm-pakket vereist.

## Test
    node --import tsx --test scripts/white-product-photos.test.ts
    npx tsc --noEmit

De hersteloptie is lokaal getest met representatieve WebP-testafbeeldingen,
niet op live Supabase-data.
