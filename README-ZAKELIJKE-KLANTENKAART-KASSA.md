# Zakelijke facturatie automatisch invullen via klantenkaart

Dit updatepakket bouwt verder op Baskets4aReason-zakelijke-klanten-Billit-update.zip van 27 december 2026. Installeer die eerdere update en de bijbehorende Prisma-migratie eerst als dat nog niet gebeurd is.

## Installatie
Maak een back-up van je project. Pak deze ZIP uit in de bestaande hoofdmap van winkelbaskets (naast package.json) met behoud van de mappenstructuur. Vervang de bestaande bestanden; behoud .env, public, database, foto's en overige bestanden. Geen nieuwe databasekolommen, Prisma-migratie of npm-pakketten nodig. Publiceer opnieuw via de bestaande Git/Vercel-workflow.

## Gebruik
1. De klant logt in op de webshop en slaat onder Mijn account de zakelijke gegevens op: bedrijfsnaam, BTW-nummer, factuuradres (inclusief bus en landcode) en facturatie-e-mailadres.
2. De actieve, bevestigde klantenkaart moet aan dat webshopaccount gekoppeld zijn. Zo niet, open de persoonlijke kaart via de bevestigingsmail terwijl de klant ingelogd is en kies Koppelen aan mijn webshopaccount. Alleen hetzelfde e-mailadres en geldig kaartbewijs mogen de kaart koppelen. Alleen een gelijk e-mailadres is niet genoeg voor automatisch ophalen.
3. Scan in de kassa de QR-code of barcode via Scan klantenkaart, gebruik een normale barcodelezer of typ de kaartcode en kies Zoeken.
4. De kassa toont naam/punten en vinkt Zakelijke klant / factuur automatisch aan als het gekoppelde actieve account geldige zakelijke gegevens heeft. Alle facturatievelden zijn vooraf ingevuld. Controleer ze voor betaling.
5. Als de aankoop particulier is, haal het zakelijke vinkje weg; de punten blijven beschikbaar. Je kunt zakelijke gegevens ook voor deze ene verkoop wijzigen, zonder het webshopprofiel te overschrijven.
6. Een nieuwe kaart, gewijzigde kaartcode, verwijderde kaart of gewiste verkoop wist de vorige zakelijke velden. Bij een particuliere of niet-gekoppelde kaart worden geen bedrijfsgegevens ingevuld. Bij een onvolledig/ongeldig profiel kunnen de velden handmatig worden ingevuld.
7. Na geslaagde betaling gebruikt de bestaande Billit-koppeling de gecontroleerde facturatiesnapshot van deze verkoop, ook met SumUp en bij cadeauponsaldo. Geen nieuwe automatische Peppol-verzending of btw-logica.

## Veiligheid
De scanroute is alleen voor actieve winkelmedewerkers met kassarechten, meldt geen account-ID of wachtwoord, geeft alleen gevalideerde zakelijke velden terug en retourneert geen cachebare gegevens. Ze koppelt nooit automatisch op basis van e-mail. Er wordt geen profiel aangepast door te scannen.

## Controle
De 23 automatische tests (gesimuleerde diensten) controleren onder andere scanvalidatie, zakelijke en particuliere accounts, niet-gekoppelde/geblokkeerde kaarten, toegangscontrole, het wissen van eerdere facturatiegegevens, verkoopsnapshots, SumUp en Billit. TypeScript is gecontroleerd. Er zijn geen echte betaaltransacties of facturen verstuurd. Test na publicatie één zakelijke en één particuliere kaart op je eigen scanner en controleer de facturatiegegevens; de fysieke scanner en live Billit zijn niet end-to-end getest.

Testcommando:
node --import tsx --test scripts/pos-business-autofill.test.ts scripts/pos-loyalty-camera.test.ts scripts/business-customers.test.ts scripts/business-billit.test.ts scripts/business-sumup.test.ts scripts/pos-sale.test.ts
