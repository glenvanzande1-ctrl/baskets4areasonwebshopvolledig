# Baskets4areason — witte productfoto's met AI

## Installatie
1. Maak een back-up van je project en database. Pak deze UPDATE-zip uit in de hoofdmap van het bestaande project (de map met package.json), met behoud van de mappenstructuur. Vervang de aangegeven bestanden.
2. Voer in PowerShell in de projectmap uit:

   ```powershell
   npm install
   npx prisma migrate deploy
   npx prisma generate
   npm run setup:photo-ai
   npm run dev
   ```

   De migratie voegt uitsluitend twee optionele velden toe aan ProductImage. Bestaande foto's, producten en voorraad worden niet gewijzigd. Indien Prisma een eerder mislukte migratie meldt, herstel die eerst; voer NOOIT migrate reset uit op productie.
3. Test eerst één foto lokaal. Push de gewijzigde bronbestanden en migratie daarna naar Git. Vercel installeert de browsermodule via prebuild wanneer het gebruikelijke buildcommando `npm run build` wordt gebruikt. De gegenereerde map public/product-photo-ai hoeft niet mee naar Git; deze wordt bij de build aangemaakt. Zorg dat het deploymentproces toegang heeft tot npm. De module wordt niet bij elke productpagina geladen.
4. Gebruik eerst één niet-kritische foto op de live shop en controleer ook herstel.

## Gebruik
- Beheer > Snel productbeheer > Nieuw product: kies foto's of maak ze met de telefoon. Laat de optie 'Automatisch witte achtergrond' aanstaan. Bij opslaan krijg je per foto een vergelijking. Kies witte versie, origineel behouden of stoppen.
- Een bestaand product openen: druk bij een foto op 'Witte achtergrond'. Na goedkeuring wordt de actieve foto vervangen. 'Origineel herstellen' zet de onbewerkte versie terug.
- 'Alle onbewerkte foto's wit maken' verwerkt foto's van één product, met controle per foto.
- 'Alle productfoto's wit maken' in Snel productbeheer verwerkt nog onbewerkte foto's van de hele catalogus, één voor één; stoppen is mogelijk.
- Ook uitgebreid productbeheer ondersteunt automatische bewerking, herstellen en individuele bewerking.
- De webshop gebruikt dezelfde bestaande fotovolgorde en URL-verwijzingen naar de actieve versie. Voorraad, betalingen en Billit blijven ongewijzigd.

## Techniek en beperkingen
De AI gebruikt het MIT-gelicentieerde BiRefNet_lite-ONNX-model (https://huggingface.co/onnx-community/BiRefNet_lite-ONNX) met Transformers.js. Geen betaalde verwijderings-API of API-sleutel: de fotoanalyse gebeurt lokaal in je browser. Bij eerste gebruik wordt ongeveer 224 MB modelgewicht plus de browser-runtime opgehaald; er is internet nodig. Op een trage telefoon kan dit lang duren of onvoldoende geheugen beschikbaar zijn. Gebruik voor bulkbewerking bij voorkeur een desktop/laptop. De browser mag het model cachen; een gewiste cache betekent opnieuw downloaden.
De foto wordt met een masker vrijstaand gemaakt, gecentreerd met witte ruimte rond het product en gecomprimeerd. Controleer altijd de details: transparante verpakking, wit lint en fijne randen kunnen verkeerd worden herkend.
De bewaarde originele foto is de eerdere webshopversie (genormaliseerd en gecomprimeerd), niet het onbewerkte camera-bestand op volledige resolutie. Bij bestaande foto's is dit de oorspronkelijke actieve URL. De vorige versie blijft in de bestaande productfoto-opslag en is terug te zetten; direct gekende storage-URL's zijn publiek volgens de bestaande architectuur. Opslagverbruik kan toenemen. Extern gehoste foto's moeten vanuit de browser geladen kunnen worden (CORS); anders upload je de foto opnieuw.
De AI-module is geïnstalleerd en gebundeld in de ontwikkelomgeving. TypeScript en zes bestaande foto-/verwijdertests zijn geslaagd. End-to-end AI-inferentie en de live Supabase-omgeving zijn niet getest: test dus een foto én herstel voordat je de bulkknop gebruikt.
