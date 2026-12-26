# Baskets4areason — winkelervaring in boetiekstijl

## Installatie
1. Maak voor de zekerheid een back-up van je actuele project.
2. Pak het ZIP-bestand uit in de hoofdmap van `winkelbaskets`, naast `package.json`, met behoud van de submappen. Vervang bestaande bestanden indien gevraagd.
3. Start lokaal met `npm run dev` of publiceer via de gebruikelijke Git/Vercel-workflow.
4. Controleer de homepagina, productoverzicht, productdetail, winkelmand, checkout en mobiele weergave.

## Wat is nieuw?
- Een rustige aankondigingsbalk, centraal eigen logo, zoekveld, categorieën, account en winkelmand.
- Warme crème-, hout- en olijftinten met het originele zwart-gouden logo.
- Een compacte sfeerbanner, nieuw binnen met echte productfoto's, categorieën, cadeaubonnen, digitale klantenkaart en nieuwsbrief.
- Responsive productkaarten met duidelijke prijzen en een knop naar het productdetail, waar je nog steeds de juiste variant kunt kiezen.
- Productfilter per categorie, zoekfunctie en sortering op naam, datum en vanafprijs. De bestaande product- en categoriegegevens komen nog steeds uit Prisma/Supabase.
- Eenvoudige mobiele navigatie; twee productkolommen op kleinere schermen.
- De bestaande checkout, account- en productdetailpagina krijgen enkele bijpassende stijlaanpassingen.

Het is een eigen ontwerp geïnspireerd op een moderne cadeauwebshop, geen kopie van Titatimi. Er zijn geen externe afbeeldingen of teksten van Titatimi gekopieerd.

De update gebruikt het bestaande `public/baskets4areason-logo.png` en `public/storefront-hero.png` indien aanwezig. Laat je huidige public-map en productfoto's daarom staan. Wanneer die bestanden ontbreken verschijnt een tekstlogo of een bestaande productfoto als terugval. De ZIP bevat geen productfoto's en wijzigt geen databasegegevens.

## Wat blijft ongewijzigd?
De kassa, beheer, productbeheer, voorraadlogica, winkelmandlogica, Mollie, SumUp, Billit, cadeaukaart- en klantenkaartlogica, e-mails en nieuwsbriefinschrijvingen. Er is geen nieuwe database-migratie, omgevingsvariabele of npm-dependency vereist.

## Automatische controles
`node --import tsx --test scripts/boutique-storefront.test.tsx scripts/account-loyalty-render.test.ts scripts/admin-loyalty-print.test.ts scripts/loyalty-qr.test.ts scripts/newsletter-signup.test.ts`

De tests gebruiken fictieve producten en geen productiegegevens. Controleer na installatie de echte foto's en mobiele weergave met je eigen webshopgegevens.
