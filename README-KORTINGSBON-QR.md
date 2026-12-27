# Baskets4aReason – QR-code voor kortingsbonnen

## Installatie
Dit is een aanvullende update op de eerdere nieuwsbrief-welkomstkorting-update.
1. Maak een back-up van de projectbestanden.
2. Pak deze ZIP uit in je bestaande projectmap; behoud de mappenstructuur en overschrijf de overeenkomstige bestanden.
3. Er zijn geen nieuwe API-sleutels, packages of databasemigraties vereist. De eerdere nieuwsbriefmigratie moet wel geïnstalleerd zijn.
4. Controleer met `npm run build` en deploy de webshop en kassa opnieuw.

## In de e-mail
De bestaande persoonlijke kortingscode wordt nu ook als QR-afbeelding meegestuurd, direct in de mail via Resend inline PNG (CID). De leesbare kortingscode blijft zichtbaar, ook wanneer de e-mailapp de afbeelding verbergt.
De QR verwijst naar exact dezelfde kortingscode; er ontstaat geen tweede bon.
De 10%-actie, eenmalig gebruik en einddatum (30 januari 2027, 23:59 Belgische tijd) veranderen niet.
Eerder verzonden e-mails worden niet automatisch opnieuw verstuurd.

## Aan de kassa
1. Voeg artikelen toe aan de verkoop.
2. Kies bij Afrekenen > Kortingscode > Scan kortingsbon.
3. Richt de camera op de QR-code die de klant op zijn telefoon toont, of kies Scan een foto.
4. De scanner vult de kortingscode automatisch in en controleert ze via de bestaande kassafunctie. Bij een geldige code wordt de korting berekend.
5. Als de mand leeg is, voeg je eerst artikelen toe en klik je daarna op Toepassen. Als de mand wijzigt, pas de code opnieuw toe.
6. Reken af zoals gewoonlijk. De code wordt pas verbruikt bij een geslaagde betaling. Bij een lopende betaling blijft de eerdere reserveringsbeveiliging van toepassing.
7. Geen camera? De leesbare code kan handmatig ingevoerd worden. Een compatibele 2D-scanner met toetsenbordinvoer kan de QR ook in het standaard zoekveld lezen; controleer de scannerinstellingen op de winkelcomputer.
Cameratoegang vereist HTTPS en toestemming van de browser. Camerabeelden blijven op het toestel.

## Beheer
Bij Beheer > Kortingscodes staat onder de code een knop QR-code tonen. Ook bestaande en handmatig aangemaakte codes tot 100 tekens krijgen zo een QR. De status en geldigheid blijven voor elk gebruik gecontroleerd. De QR zelf bevat alleen de kortingscode, geen e-mailadres of klantgegevens.
Een handmatig aangemaakte code wordt niet automatisch via e-mail verzonden (er is geen ontvanger gekoppeld aan die code).

## Testen
- In E-mailtestmodus > Nieuwsbrief – welkomstkorting kan je een fictieve e-mail met QR bekijken. De test-QR kan niet worden ingewisseld.
- Voor een volledige scan- en betaaltest gebruik je een geldige code in een testinstallatie.
- Controleer de ontvangen mail in je echte e-mailapp en scan hem op je kassa/iPad.
- Probeer na een geslaagde testbetaling dezelfde code nog eens in de webshop of aan de kassa.
- Er zijn geen live e-mails verstuurd of echte betaaltransacties uitgevoerd bij het bouwen van deze update.
