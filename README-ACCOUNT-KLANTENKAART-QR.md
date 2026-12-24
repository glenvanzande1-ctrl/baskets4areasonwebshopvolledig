# QR-klantenkaart rechtstreeks in Mijn account

Deze update sluit aan op de vorige QR-klantenkaartupdate. De bestaande QR-component en generator zijn ook meegeleverd; de vorige kassa-scannerupdate blijft nodig om QR aan de kassa te scannen.

## Installatie
1. Maak een back-up van je project.
2. Pak de update uit in je bestaande projectmap winkelbaskets met behoud van de mappenstructuur. Vervang de meegeleverde bestanden.
3. Push naar GitHub en laat Vercel opnieuw deployen. Er zijn geen nieuwe packages, database-migraties of omgevingsvariabelen nodig.

## Gebruik
- Log in op https://webshop.baskets4areason.be/account. Een gekoppelde, bevestigde en actieve klantenkaart verschijnt rechtstreeks bovenaan, samen met het actuele puntensaldo, voortgang, QR-code en gewone barcode.
- Bij een bestaande maar nog niet gekoppelde kaart: klik op Klantenkaart aanvragen of koppelen. Gebruik het e-mailadres van je account. Open de bevestigingsmail terwijl je in dezelfde browser ingelogd bent. Of open je bestaande persoonlijke digitale kaart en kies Koppelen aan mijn webshopaccount. Daarna wordt de kaart automatisch getoond bij Mijn account.
- Toon de QR rechtstreeks aan de kassa. De scanner van de eerdere QR-update leest dezelfde B4L-code.
- De koppeling is eenmalig. Herlaad Mijn account na een verkoop om het nieuwe puntensaldo op te halen.

## Veiligheid
Er wordt uitsluitend gelezen op de bestaande klant-ID uit de geverifieerde sessie. Registratie in de webshop verifieert het e-mailadres op zichzelf niet; daarom wordt een bestaande kaart nooit zonder bewijs van e-mailtoegang gekoppeld of zichtbaar gemaakt op basis van e-mail alleen. Geen QR of privékaartlink bij geblokkeerde, ongeverifieerde, ongeldige of ongekoppelde kaart. Bij gepauzeerd spaarprogramma verschijnt een melding. Er worden geen punten gewijzigd of nieuwe kaarten gemaakt door het accountscherm te openen.
