# Baskets4areason — eigen merkstijl met witte productfoto's

Gebaseerd op de herstelde webshoplayout van 24 december 2026. De indeling blijft behouden, met de donkere merkstijl, warme goudaccenten en klassieke typografie van baskets4areason.be. De bestaande sfeerfoto wordt gebruikt als brede donkere banner.

## Installatie
1. Pak het ZIP-bestand uit in de hoofdmap van winkelbaskets, naast package.json. Vervang bestaande bestanden.
2. Behoud je huidige public-map, inclusief baskets4areason-logo.png en storefront-hero.png, en je productfoto's in Supabase.
3. Start lokaal met npm run dev of publiceer via de gebruikelijke Git/Vercel-workflow.

## Productafbeeldingen
De achtergrond van productkaarten, categorieafbeeldingen, productdetailfoto's en kleine fotovoorbeelden is zuiver wit (#ffffff). De foto's worden in verhouding getoond met object-fit: contain, zodat de afbeelding niet wordt afgesneden. De originele afbeeldingen worden niet aangepast of opnieuw geüpload. De sterren en het decoratieve favorietenhart op de productkaart zijn verwijderd omdat deze geen echte beoordelingen of favorieten voorstelden.

De kassa, beheer, database, producten, voorraad, betalingen, QR-klantenkaarten, cadeaubonnen en nieuwsbrief blijven ongewijzigd. Geen Prisma-migraties, nieuwe npm-pakketten of omgevingsvariabelen nodig.

## Controle
De bestaande stylesheet blijft intact. De nieuwe app/baskets-brand.css wordt erna geladen. Test de layout op jouw werkelijke logo, sfeerfoto's en productfoto's, op desktop en telefoon.
