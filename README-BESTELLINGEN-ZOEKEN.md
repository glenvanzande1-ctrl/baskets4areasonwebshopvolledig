# Baskets4aReason — bestellingen zoeken

Pak dit ZIP-bestand uit in de hoofdmap van winkelbaskets, naast package.json. Vervang bestaande bestanden en publiceer opnieuw via Vercel.

Ga naar Beheer > Bestellingen. Vul een volledig of gedeeltelijk ordernummer, voornaam, achternaam, volledige naam of e-mailadres in. Kies optioneel een besteldatum. Klik op Zoeken. Met Wissen worden beide filters gewist. De datum is de dag waarop de bestelling is geplaatst (Belgische tijd), niet noodzakelijk de betaaldatum.

De filters zoeken in alle webshopbestellingen, ook in oudere orders. Resultaten worden per 100 getoond. De expliciete teruglink vanaf een orderdetail behoudt de filters en pagina.

Alleen het beheeroverzicht van webshopbestellingen verandert; kassa, betalingen en bestaande gegevens blijven ongewijzigd. Geen Prisma-migratie of nieuw npm-pakket nodig.

Tests: node --import tsx --test scripts/admin-order-search.test.ts scripts/admin-navigation.test.ts
De filterlogica is lokaal getest; de live klantenbestellingen zijn niet benaderd.
