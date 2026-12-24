# QR-codes bekijken en afdrukken in het klantenkaartenbeheer

## Installatie
1. Pak dit ZIP-bestand uit in de hoofdmap van het bestaande project (`winkelbaskets`), waar `package.json` staat. Behoud de mapstructuur en vervang de bestaande bestanden wanneer daarom wordt gevraagd.
2. Start het project lokaal om het te controleren of publiceer de gewijzigde bestanden via de gebruikelijke deployment.
3. Er zijn geen Prisma-migraties, nieuwe omgevingsvariabelen of nieuwe npm-pakketten nodig ten opzichte van het huidige project.

## Gebruik
- Log in als beheerder of manager en ga naar **Beheer > Klantenkaarten**.
- Zoek eventueel op naam, e-mail of kaartnummer. Iedere kaart met een geldige kaartcode heeft een QR-voorbeeld.
- Klik op de QR-code of **QR-code bekijken / afdrukken**. Een nieuw tabblad opent met de kaart van die klant.
- Klik op **Klantenkaart afdrukken**, kies de printer of Opslaan als PDF. Het ontwerp is ca. 85 × 54 mm (lange namen kunnen het hoger maken); gebruik ware grootte (100%) op voldoende breed papier. Schakel desgewenst de browserkop- en voetteksten uit.
- Alleen de kaart wordt afgedrukt: naam, QR-code, kaartnummer en eventuele inactieve/teststatus. Geen e-mail, puntensaldo of geheime webkaartlink.
- Een geblokkeerde of nog niet bevestigde kaart is wel zichtbaar en afdrukbaar, maar blijft onbruikbaar aan de kassa. Testkaarten worden gemarkeerd.

De QR-code bevat het bestaande B4L-kaartnummer, gelijk aan de digitale klantenkaart; er wordt geen nieuwe kaart aangemaakt en er worden geen punten gewijzigd. De afzonderlijke afdrukpagina is alleen toegankelijk voor bevoegde personeelsaccounts en valt onder de bestaande no-store/noindex headers voor klantenkaartpagina's.

## Controle
`node --import tsx --test scripts/admin-loyalty-print.test.ts scripts/loyalty-qr.test.ts scripts/account-loyalty-render.test.ts scripts/pos-loyalty-camera.test.ts`

De scanbaarheid van de QR-matrix en toegang tot de afdrukpagina zijn automatisch getest. Test na installatie ook een echte afdruk op je eigen printer en scan deze in de kassa.
