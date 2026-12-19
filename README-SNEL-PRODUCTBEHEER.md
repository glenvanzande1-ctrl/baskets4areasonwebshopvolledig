# Baskets4aReason — Snel productbeheer

## Installatie
Dit updatepakket is gebaseerd op de projectversie met klantenkaarten, nieuwsbrief en cadeaubonnen van 14 december 2026. Maak vooraf een back-up van je lokale project. Pak de ZIP uit **in de hoofdmap van het bestaande project** (waar package.json zich bevindt), met behoud van de mappenstructuur. Laat de bestaande .env en database-instellingen ongemoeid.

Het pakket bevat alleen gewijzigde/nieuwe bronbestanden; geen extra afhankelijkheden, geen nieuwe Prisma-migratie. Je hoeft voor deze functie geen SQL uit te voeren. Eventuele nog openstaande migratieproblemen uit vroegere updates staan hier los van.

Start lokaal met:
```powershell
npm run dev
```
Meld je aan met een bestaand beheerder- of manageraccount via de personeelslogin. Ga naar **Beheer → Snel productbeheer**. Rechtstreeks: `/admin/snel-productbeheer`. Test eerst vóór je de broncode via je bestaande hostingworkflow publiceert.

## Voor de klant
- Kies **+ Nieuw product**. Maak een foto met de telefoon of kies meerdere foto's in de galerij. Kies eventueel een andere hoofdfoto.
- Geef het artikel een naam, categorie, verkoopprijs inclusief BTW, correct BTW-tarief en eventueel beschrijving/barcode.
- Laat Voorraad opvolgen aan voor getelde producten en geef de beginvoorraad op. Zet het uit voor onbeperkte artikelen.
- Laat Zichtbaar in webshop en kassa aangevinkt om na succesvol opslaan te publiceren. Zet het uit om het product eerst te controleren.
- Klik Product opslaan. Een SKU wordt automatisch aangemaakt. Beginvoorraad wordt in dezelfde databasetransactie geregistreerd, inclusief mutatiehistoriek.
- Foto's worden automatisch geoptimaliseerd vóór de upload via de bestaande Supabase Storage. Als een upload faalt, kan het product al bestaan; open dit product om ontbrekende foto's toe te voegen. Maak het niet opnieuw aan. Bij foto's wordt het product eerst verborgen aangemaakt en pas na geslaagde uploads gepubliceerd.
- Zoek bestaande producten op naam, SKU of barcode. Filter op categorie, lage voorraad, ontbrekende foto's of verborgen producten.
- Klik Wijzigen om gegevens, prijzen, barcodes of foto's te beheren. Bij meerdere varianten selecteer je de juiste uitvoering; sla wijzigingen op vóór je wisselt.
- In de productlijst: + en − wijzigen de fysieke voorraad telkens met één stuk. Via Aantal boek je meerdere stuks bij of af. Gereserveerde voorraad wordt beschermd door de bestaande voorraadlogica. Via Historiek / minimumvoorraad ga je naar het bestaande detailbeheer.
- Het uitgebreide productbeheer blijft bestaan voor extra varianten, SKU's, gewichten, maten, kleuren en voorraadinstellingen.

## Controle vóór livegang
1. Maak een verborgen testartikel met foto, prijs, btw, categorie en beginvoorraad 2.
2. Open het artikel en controleer foto en voorraad; boek 1 stuk bij en weer af.
3. Controleer het voorraadbeheer en de mutatiehistoriek.
4. Maak het testartikel zichtbaar en bekijk de webshop en kassa. Rond geen echte testverkoop af.
5. Verberg het testartikel opnieuw. Test fotograferen ook op de smartphone/iPad; de precieze camerakiezer hangt af van het toestel.

## Technisch
De nieuwe pagina en API zijn beperkt tot ADMIN/MANAGER. Er worden geen aparte accounts, database, storagebucket of licenties gebruikt. De bestaande product-, foto- en voorraadmodellen blijven gelijk. AI-achtergrondverwijdering is niet inbegrepen. 
