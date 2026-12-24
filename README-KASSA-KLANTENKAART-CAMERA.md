# Klantenkaart scannen met de camera – Baskets4aReason

Deze update is voor het bestaande kassasysteem met camera-productscanner en digitale klantenkaarten.

## Installatie
1. Maak een back-up van de huidige broncode.
2. Pak het ZIP-bestand uit in de bestaande projectmap (bijvoorbeeld C:\Users\User\winkelbaskets). Behoud de mapstructuur en overschrijf alleen de meegeleverde bestanden.
3. Push naar GitHub en laat Vercel opnieuw deployen.
4. Geen nieuwe database-migratie, omgevingsvariabele of npm-package nodig. De bestaande ZXing-scanner en klantenkaart-API worden hergebruikt.

## Gebruik
1. Open op je telefoon of tablet de bestaande kassa: https://webshop.baskets4areason.be/pos en log in als personeel.
2. Voeg de producten toe zoals gewoonlijk.
3. Onder Afrekenen > Klantenkaart staat een nieuwe knop **Scan klantenkaart**.
4. Tik hierop, geef zo nodig cameratoegang en houd de B4L-barcode op de fysieke/digitale klantenkaart volledig en scherp in beeld. Als de camera niet beschikbaar is, kies Scan een foto.
5. Bij herkenning stopt de camera, verschijnt de code in het veld en zoekt de kassa automatisch de klant op. De naam, het actuele puntensaldo en de te verdienen punten worden zichtbaar. Je hoeft niet opnieuw op Zoeken te klikken.
6. Reken af zoals gewoonlijk. De punten worden pas verwerkt via de bestaande afloop van de verkoop. Eventueel punten inwisselen blijft een afzonderlijke keuze.

De knop gebruikt de camera van het toestel waarop de kassa geopend is; het is geen koppeling van een losse telefoon aan een andere desktop-kassasessie. De browser bepaalt of cameratoestemming opnieuw nodig is; dit kan de website niet uitschakelen.

## Beveiliging
- Accepteert alleen het bestaande B4L-formaat (Code128, 16 hexadecimale tekens na B4L-).
- Een QR-code met een private kaartlink, cadeaubon of productbarcode wordt niet als klantenkaart verwerkt.
- Bestaande kassa-API weigert onbekende, geblokkeerde, ongeverifieerde kaarten en ongeautoriseerde aanvragen. Klantenkaart opzoeken schrijft geen punten, betalingen of voorraad naar de database.
- Een lopende betaling of klantenkaartcontrole blokkeert een nieuwe scan. Bij geannuleerde scan blijft de huidige kaart behouden.
- Bestaande productcamera en handmatige invoer/Zebra blijven beschikbaar. De productcamera verwijst bij een B4L-code naar de klantenkaartscanner, zodat er geen nieuw product van wordt gemaakt.
- Camera wordt na een geldige scan of sluiten gestopt. Foto's en camerabeelden worden lokaal gedecodeerd.

## Controle
27 automatische tests geslaagd (echte digitale Code128-kaart als raster gedecodeerd, validatie, read-only API-lookup, bestaande barcodes en POS-puntenlogica). Test na deployment met een echte smartphonecamera en een scherm met de digitale kaart; er is geen live aankoop of cameratoestel gebruikt tijdens de automatische controle.
