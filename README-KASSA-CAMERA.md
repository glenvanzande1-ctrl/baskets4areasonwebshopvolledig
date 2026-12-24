# Camera scannen in kassa en productbeheer

## Installatie
Deze ZIP bevat uitsluitend de gewijzigde/nieuwe bestanden, gebaseerd op de meest recente projectversie (admin-dashboard, uitloggen, SumUp en eerdere barcodescanner). Pak uit in je projectmap en behoud de mappenstructuur. Laat overeenkomstige bestanden vervangen. Commit/push de wijzigingen en deploy opnieuw via Vercel. Geen nieuwe npm-pakketten, .env-variabelen of Supabase-migraties nodig als de eerdere barcodescanner al geïnstalleerd is. Open na deployment de kassa opnieuw via HTTPS.

## Kassa
1. Log in op de fysieke kassa op de telefoon of tablet waarmee je wil scannen.
2. Tik onder Product toevoegen op Scan camera. Sta de camera toe indien je browser dat vraagt.
3. Richt de achtercamera op de barcode. Een actief product met exact die barcode wordt toegevoegd aan de actieve verkoop, met de bestaande prijs, BTW en voorraadcontrole. Er wordt nog geen betaling gestart.
4. De scanner toont de productnaam, prijs en het aantal in de verkoop. Richt op het volgende artikel en tik op Volgende barcode. De camera blijft open. Dezelfde barcode wordt pas opnieuw toegevoegd wanneer je bewust opnieuw scant.
5. Tik op Klaar om de camera te sluiten. Reken af zoals vroeger (SumUp, cash, cadeaubon).
6. Bij een onbekende geschikte barcode (6–64 tekens) opent het bestaande formulier voor snel product toevoegen. Een inactief product of onvoldoende voorraad geeft een melding. Bij een fout kun je opnieuw scannen, of het product handmatig zoeken.
7. Je Zebra-scanner en manuele invoer blijven werken. Je kunt ook een foto van een barcode lezen.

## Cameratoestemming
Browsertoestemming kan niet door de site worden afgedwongen of stilzwijgend onthouden. Safari op iPhone/iPad: open de webshop, paginamenu > Website-instellingen > Camera > Sta toe. Android Chrome: open de webshop, kies het site-informatie-icoon > Machtigingen > Camera; kies toestaan tijdens sitebezoeken, niet eenmalig. Dit geldt alleen voor de gebruikte HTTPS-webshop, op dat toestel en die browser. De exacte knoppen kunnen verschillen per versie. Gebruik geen privétab als de toestemming niet onthouden wordt. Zie ook:
- https://support.apple.com/guide/iphone/browse-the-web-privately-iphb01fc3c85/ios
- https://support.google.com/chrome/answer/114662?co=GENIE.Platform%3DAndroid

In productbeheer sluit de scanner na het invullen van één barcode zodat je het product kunt opslaan. Als de browser toegang onthoudt, hoef je die de volgende keer niet opnieuw te geven. In de kassa blijft de camera open tussen opeenvolgende scans. De camera wordt gestopt bij sluiten, verlaten/verborgen tabblad, of een vergrendelde kassa. De site verstuurt enkel de gelezen barcode naar de bestaande productzoek-API, geen beelden. Camera wordt enkel toegestaan voor de productbeheerpagina's en /pos, niet voor de publieke webshop. Microfoon blijft geblokkeerd.

## Controle na deployment
Test met één bekend artikel, hetzelfde artikel tweemaal, een artikel zonder beschikbare voorraad en een onbekende barcode. Controleer het totaal en sluit de scanner. Controleer de bestaande Zebra- en manuele invoer. Test op het echte toestel; lokale tests hebben geen fysieke camera gebruikt. De wijziging is niet rechtstreeks op productie gedeployed.
