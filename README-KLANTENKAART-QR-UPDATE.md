# Klantenkaart QR-update – Baskets4aReason

De bestaande Code 128 barcode is technisch geldig maar lang. Bij klein weergeven, reflecties of onvoldoende contrast kan de camera moeite hebben om de smalle streepjes te lezen. De QR-code is een alternatief met aanzienlijk grotere modules op een mobiel scherm.

## Installatie
Maak een back-up. Pak het ZIP-bestand uit in de bestaande projectmap winkelbaskets met behoud van de mappenstructuur. Vervang de meegeleverde bestanden, push naar GitHub en laat Vercel opnieuw deployen. Er zijn geen nieuwe dependency's, omgevingsvariabelen of database-migraties nodig.

## Gebruik
- Open een bestaande digitale webklantenkaart opnieuw vanuit de bestaande e-mail of bewaarde link. Diezelfde kaart toont nu standaard een grote QR-code op een witte achtergrond. Open 'Toon gewone barcode' voor de oorspronkelijke Code 128.
- Open de kassa op het toestel waarmee je scant. Kies bij Afrekenen 'Scan klantenkaart'. Richt de camera op de QR-code (of Code 128). De camera zoekt het bestaande B4L-nummer op en toont naam en saldo zoals voorheen.
- Houd de QR-code op het scherm van de klant volledig in beeld, verhoog zo nodig de helderheid en vermijd reflecties. Als je een screenshot van een kaart hebt, kan 'Scan een foto' ook worden gebruikt. Handmatige invoer blijft mogelijk.
- De QR bevat alleen het bestaande B4L-klantenkaartnummer, nooit de privélink of het bevestigingstoken.
- De productscanner blijft ongewijzigd: deze herkent de gewone productbarcodes. De speciale klantenkaartscanner kan QR en Code 128 lezen.
- Er worden geen nieuwe klantenkaarten aangemaakt en er verandert niets aan de bestaande kaartnummers, punten of database. Google Wallet blijft ongewijzigd; open de digitale webkaart als je daar een QR-code wilt gebruiken.
- De tests lezen de gegenereerde SVG-QR-runs terug als rasterbeeld en controleren exact dezelfde B4L-code; ook de Code128, productscanner, personeelscontrole en spaarpuntenlogica zijn gecontroleerd. De fysieke camera en Zebra-scanner zijn niet getest in deze ontwikkelomgeving. Als de echte scanner ook QR niet kan lezen, controleer schermhelderheid, focus en scannerinstellingen.
