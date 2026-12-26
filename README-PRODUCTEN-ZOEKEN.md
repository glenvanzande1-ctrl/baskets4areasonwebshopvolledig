# Baskets4aReason — producten en varianten zoeken

Pak het ZIP-bestand uit in de hoofdmap van winkelbaskets, naast package.json. Vervang bestaande bestanden en publiceer opnieuw via Vercel.

Ga naar Beheer > Producten en varianten. Zoek op productnaam, SKU, barcode, categorie, kleur, maat of gewicht (bijv. 935g of 935 g). De zoekfunctie ondersteunt delen van woorden/codes en is hoofdletterongevoelig. Gebruik de keuzelijsten om categorie en productstatus (actief of verborgen) te combineren met de zoektekst. Klik Zoeken of druk Enter; Wissen toont alle producten opnieuw.

Alle producten worden in de database doorzocht, ook verborgen producten tenzij de statusfilter anders aangeeft. Bij een treffer op variantgegevens verschijnt een korte lijst met passende varianten, inclusief SKU en barcode. De bestaande productprijs, varianten-aantal, bewerkingsknop en meldingen blijven behouden. De teruglink op de productdetailpagina behoudt de zoekfilters. Opslaan/verwijderen volgt nog de bestaande doorverwijzing met succesmelding.

Geen Prisma-migratie, omgevingsvariabele of nieuw npm-pakket nodig. Kassa, voorraad, foto's, webshop en snel productbeheer veranderen niet.

Tests: node --import tsx --test scripts/admin-product-search.test.ts scripts/admin-order-search.test.ts scripts/admin-navigation.test.ts
De filterlogica is lokaal getest; er is geen live database benaderd.
