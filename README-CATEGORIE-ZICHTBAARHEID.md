# Baskets4aReason — categorieën zichtbaar of verborgen

Pak het ZIP-bestand uit in de hoofdmap van winkelbaskets, naast package.json. Vervang bestaande bestanden; behoud public, .env, database en alle andere bestanden. Publiceer vervolgens opnieuw via Vercel.

## Gebruiken
Ga naar Beheer > Categorieën. Bij iedere categorie zie je Zichtbaar webshop of Verborgen webshop, met de knop Inactief zetten of Activeren. Bevestig de wijziging. Alle bestaande producttoewijzingen blijven behouden. De actie wordt gelogd.

Een verborgen categorie en alle gekoppelde producten verdwijnen uit de publieke categorieën, homepage, winkeloverzicht en zoekresultaten. Directe productlinks geven niet meer beschikbaar. Klanten kunnen geen nieuwe winkelmandregels of bestellingen voor verborgen producten aanmaken. Als zo'n product al in een winkelmand zit, blijft het herkenbaar als niet beschikbaar en kan de klant het verwijderen vóór het afrekenen.

De status betreft alleen zichtbaarheid in de webshop. Producten blijven beschikbaar in de fysieke kassa als hun eigen product- en variantstatus actief zijn. Beheer, voorraad, foto's, categorie-indeling en eerdere bestellingen blijven behouden. Reeds aangemaakte betaalorders worden niet geannuleerd. Bij het heractiveren van de categorie verschijnen alleen producten die zelf actief zijn en een actieve variant hebben. Producten zonder categorie blijven gewoon beschikbaar. De afzonderlijke cadeaubon- en klantenkaartmodules zijn geen productcategorieën en worden niet door deze instelling gewijzigd.

## Test
1. Kies tijdelijk een testcategorie met een actief product.
2. Zet de categorie inactief, controleer homepage, winkeloverzicht, zoeken en een bekende directe productlink.
3. Probeer vanuit een eerder geopende winkelmand af te rekenen: het product moet verwijderd worden.
4. Controleer het product in de kassa en activeer de categorie opnieuw.

Geen Prisma-migratie of nieuwe npm-pakketten/omgevingsvariabelen nodig. De bestaande Category.active-kolom wordt gebruikt.

De lokale geautomatiseerde tests (27) controleren de regels, de koppeling met de pagina's, het blokkeren van een nieuwe verborgen checkout en regressies van kassaverkoop. Er zijn geen live producten of betalingen gewijzigd of getest.
