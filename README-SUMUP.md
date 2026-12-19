# SumUp Solo – fysieke kassa Baskets4aReason

Deze update voegt de Cloud API van SumUp toe aan de bestaande fysieke kassa. Mollie blijft de online betaalprovider. Deze update bouwt voort op de versie met klantenkaarten, snel productbeheer en producten verwijderen.

## 1. Update installeren
1. Maak een kopie van je project en een databaseback-up. Zorg dat er geen actieve kassaverkoop loopt.
2. Pak de ZIP uit in je projectmap (bijvoorbeeld `C:\Users\User\winkelbaskets`). Laat de mappenstructuur intact en bevestig het vervangen van bestanden. Laat je bestaande .env en instellingen staan.
3. Open PowerShell in de projectmap. Voer uit:

```powershell
npx prisma generate
npx prisma migrate deploy
```

Er is een nieuwe migratie `20261219100000_sumup_solo` die de tabel PosSumUpAttempt toevoegt. Als de migratie faalt, stop en controleer de foutmelding; gebruik nooit prisma migrate reset op je productiedatabase. Er zijn geen nieuwe npm-pakketten nodig.

## 2. SumUp-account en API
- Log in op https://me.sumup.com met het account van de winkel.
- Open je profiel > Settings > For Developers > Toolkit > API Keys en maak een secret API key.
- Zoek de merchant code van je winkel op (in het account/de developer-instellingen).
- Plaats onderstaande variabelen alleen in je eigen .env en, voor een online deployment, in de beveiligde omgevingsvariabelen van de hosting. Vul de echte waarden daar in, deel geen secrets in chat of Git. Voeg geen NEXT_PUBLIC_ voorvoegsel toe.

```dotenv
SUMUP_ENABLED=false
SUMUP_API_KEY=VUL_HIER_JE_GEHEIME_API_KEY_IN
SUMUP_MERCHANT_CODE=VUL_HIER_JE_MERCHANT_CODE_IN
SUMUP_READER_ID=
SUMUP_CALLBACK_BASE_URL=https://jouw-publieke-domein.be
# Optioneel, enkel indien SumUp deze gegevens voor je integratie heeft verstrekt:
# SUMUP_APP_ID=
# SUMUP_AFFILIATE_KEY=
```

Het callbackadres is het publieke HTTPS-hoofdadres van je app (zonder extra pad), niet localhost. De webhook-route wordt automatisch toegevoegd. De API-key, merchant code en reader-ID moeten bij hetzelfde account horen. Bij Vercel: Project > Settings > Environment Variables; daarna opnieuw deployen. Herstart de server na wijzigingen.

## 3. Solo koppelen
1. Laad de Solo op, update de firmware (minimaal 3.3.24.3) en verbind hem met internet/wifi.
2. Log uit op de Solo. Open Verbindingen > API > Verbinden (Connections > API > Connect).
3. Open in het webshopbeheer **SumUp Solo** (/admin/sumup), ingelogd als beheerder.
4. Vul de tijdelijke code (8-9 tekens; ongeveer vijf minuten geldig) en een herkenbare naam in. Klik Solo koppelen.
5. Wacht tot de terminal bevestigt dat de koppeling is gelukt. Kopieer de reader-ID (begint met rdr_) naar SUMUP_READER_ID. Herstart/redeploy.
6. Test de configuratie eerst in een aparte testomgeving met SumUp sandbox/Virtual Solo en een openbare HTTPS callback. Zet alleen in de testomgeving SUMUP_ENABLED=true. Gebruik gescheiden test- en productiedatabases/-accounts.
7. Activeer SUMUP_ENABLED=true in productie pas wanneer de tests correct zijn afgerond en de productie-Solo gekoppeld is. Herstart/redeploy.

## 4. Betalen
- Voeg producten, barcodes of vrije bedragen toe zoals gewoonlijk. Kies Kaart · SumUp.
- Klik Betaal met SumUp; de server stuurt het nog te betalen bedrag in eurocenten naar de Solo.
- Laat de klant betalen. Een verzoek dat door de terminal is aangenomen is nog geen betaling.
- Wacht op bevestiging in de kassa. Pas na controle van de geslaagde transactie worden de verkoop, voorraad, bon en punten definitief geregistreerd. Cash en volledig met cadeaubon betalen blijven ongewijzigd.
- Is een betaling geweigerd of geannuleerd, wacht tot de kassa dit bevestigt. Daarna kun je een nieuwe betaling starten.
- Bij een onzekere uitkomst: start GEEN tweede betaling. Klik Betaalstatus opnieuw controleren. De aanvraag wordt bewaard, ook bij het herladen van de pagina. Beheer > SumUp Solo toont openstaande aanvragen. Controleer het SumUp-dashboard en raadpleeg de beheerder/support bij een blijvende onzekere status. Verander niet van reader-ID, merchant, key of activeer/deactiveer de koppeling zolang er nog een betaling openstaat.
- Als een onderbroken startaanvraag na herladen niet gevonden wordt: laat de beheerder de aanvraag, serverlogs en het SumUp-dashboard nakijken. Een lege status alleen bewijst niet dat er geen betaling heeft plaatsgevonden. Er is bewust geen knop om een onzekere betaling als betaald of mislukt te forceren.

## 5. Testlijst vóór gebruik
- Geslaagde en geweigerde testbetaling; annulering op de Solo.
- Dubbel klikken; pagina herladen tijdens betaling; netwerkverlies.
- Controleer één bon, één verkoop en correcte voorraad/punten/cadeaubonsaldi.
- Controleer losse bedragen, deels met cadeaubon, cash en volledige cadeaubonbetaling.
- Controleer dat de online checkout nog via Mollie loopt.

## 6. Afbakening
De normale kaartbetaling in de kassa wordt gekoppeld. De aparte uitgifte van cadeaubonnen via /pos/cadeaubon is niet automatisch gekoppeld; controleer de externe betaling bij die uitgifte handmatig. Een retour in de kassa voert niet automatisch geld terug via SumUp: voer de kaartterugbetaling apart uit in SumUp en voorkom dubbele terugbetalingen. Bij een onzekere betaling is de terminal voor nieuwe POS-betalingen geblokkeerd totdat de uitkomst bevestigd is; er is geen automatische timeout die de blokkering opheft. De nieuwe code is lokaal gecontroleerd, niet met jouw echte SumUp-account of terminal getest.

Officiële documentatie:
- https://developer.sumup.com/terminal-payments/cloud-api/
- https://developer.sumup.com/api/readers/create/
- https://developer.sumup.com/api/readers/create-checkout/
- https://developer.sumup.com/api/transactions/get/
