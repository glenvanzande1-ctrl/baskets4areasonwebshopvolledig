# Nieuwe beheeromgeving Baskets4aReason

Deze update moderniseert alle pagina’s onder /admin; de klantenwebshop en de fysieke kassa houden hun bestaande uiterlijk en werking. De update is gebaseerd op het project na de SumUp- en barcodescanner-updates.

## Installatie
1. Maak een kopie van je huidige project.
2. Pak de ZIP uit in je projectmap (bijvoorbeeld C:\Users\User\winkelbaskets); behoud de mapstructuur en vervang de bestaande bestanden.
3. Voer in PowerShell in die map npm install uit. De update voegt Lucide-pictogrammen als npm-afhankelijkheid toe. package.json en package-lock.json horen samen.
4. Commit/push en deploy opnieuw naar Vercel, of herstart je lokale server.
5. Log in als beheerder of manager.

Er is geen nieuwe databasewijziging, API-sleutel of .env-variabele nodig. De eerdere SumUp- en barcode-updates blijven nodig indien je deze functies gebruikt.

## Bediening
- Desktop: vaste zijbalk met gegroepeerde onderdelen; de actieve module is gemarkeerd. Klik bovenaan op Webshop of Kassa om naar die omgeving te gaan.
- Telefoon/tablet: open de zijbalk via de menuknop linksboven.
- Dashboard: omzet, betaalde online orders en geregistreerde kassaverkopen van vandaag (Belgische tijd), lage voorraad in de actieve standaardlocatie, recente online bestellingen en openstaande bestellingen. De omzet gebruikt dezelfde berekening als de bestaande rapportering.
- Snel productbeheer en de nieuwe productknop blijven direct bereikbaar. Alle bestaande formulieren en beheerfuncties zijn behouden.
- Admin-only onderdelen (Billit, SumUp, personeel en systeemcontrole) zijn zichtbaar voor beheerders. Managers zien hun toegankelijke modules. Kassiers worden naar de kassa gestuurd; beheerpagina’s vereisen een geldige personeelslogin.

Controleer na deployment je dashboard, de mobiele menuknop en de barcodecamera op je toestel. Er zijn geen wijzigingen aan betaalintegraties of aan de voorraadlogica.
