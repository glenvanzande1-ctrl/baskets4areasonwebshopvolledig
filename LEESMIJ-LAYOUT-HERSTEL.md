# Terug naar de webshoplayout van vóór 26 december 2026

Dit herstelpakket bevat de zeven originele layoutbestanden uit de versie van 24 december, exact zoals ze waren vóór de boetiek- en luxe-aanpassingen.

## Installatie
1. Pak dit ZIP-bestand uit in de hoofdmap van het bestaande project winkelbaskets, naast package.json. Overschrijf de bestaande bestanden.
2. Start lokaal met npm run dev of publiceer opnieuw via de gebruikelijke Git/Vercel-workflow.

## Optioneel: ongebruikte layoutbestanden opruimen
De volgende bestanden zijn uitsluitend toegevoegd door de twee layoutupdates van 26 december. Ze worden niet meer gebruikt. Als je een van beide updates had geïnstalleerd, mag je deze bestanden verwijderen. Verwijder zeker het oude layouttestbestand als je alle tests uitvoert.
- app/boutique.css
- app/luxury.css
- components/StoreBrand.tsx
- components/StoreHeroImage.tsx
- scripts/boutique-storefront.test.tsx
- public/luxury-gifting-hero.webp
- README-BOUTIQUE-WEBSHOP.md
- README-LUXE-WEBSHOP.md

Laat alle andere bestanden, je bestaande logo en storefront-hero.png, je productfoto's en de .env ongemoeid.

De klantenkaarten en QR-afdrukfunctie, webshopbetalingen, fysieke kassa, voorraad, beheer, nieuwsbrief en cadeaubonnen blijven behouden. Geen databasewijzigingen, Prisma-migraties of nieuwe npm-pakketten nodig.
