# Baskets4areason — luxe webshop

Deze update vervangt de vorige boetiekstijl door een eigen merkstijl: diepzwart, champagnegoud en ivoor, met klassieke serif-koppen, een grote donkere campagnefoto en een rustige productpresentatie.

## Installatie
1. Maak een back-up van je actuele project.
2. Pak de ZIP uit in de hoofdmap van `winkelbaskets`, naast `package.json`, met behoud van de submappen en vervang de bestaande bestanden.
3. De nieuwe `public/luxury-gifting-hero.webp` is inbegrepen. Laat je andere bestaande bestanden in `public` en je productfoto's gewoon staan.
4. Start met `npm run dev` of publiceer via de gebruikelijke Git/Vercel-workflow.

De patch is zelfstandig ten opzichte van de vorige layoutpatch: alle benodigde gewijzigde componenten zijn inbegrepen. De oude `app/boutique.css` hoeft niet verwijderd te worden; deze wordt niet meer geladen.

## Wat is aangepast?
- Donkere header met bestaande logo en subtiele champagnekleurige accenten.
- Grote campagnebanner met originele, gegenereerde sfeerfotografie (geen afbeelding van een specifiek te koop aangeboden product).
- Fotogerichte categorieën, productkaarten met echte prijzen en bestaande productlinks.
- Lichtere product-, account- en checkoutpagina's met donkere knoppen.
- Cadeaubon- en klantenkaartsectie, nieuwsbrief en responsieve mobiele indeling.
- Bestaande filters, zoekfunctie en sortering zijn behouden.

## Wat blijft ongewijzigd?
Het beheer, de fysieke kassa, database, voorraad, betalingen, e-mails, klantenkaarten en cadeaubonnen blijven werken via dezelfde backend. Er zijn geen Prisma-migraties, nieuwe npm-pakketten of omgevingsvariabelen nodig.

## Controle
`node --import tsx --test scripts/boutique-storefront.test.tsx scripts/account-loyalty-render.test.ts scripts/admin-loyalty-print.test.ts scripts/loyalty-qr.test.ts scripts/newsletter-signup.test.ts`
De tests gebruiken fictieve data. Controleer op je eigen installatie nog de werkelijke productfoto's, mobiele weergave en checkout.
