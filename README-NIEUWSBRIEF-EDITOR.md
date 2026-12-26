# Nieuwsbriefeditor — Baskets4aReason

## Installatie
1. Pak dit ZIP-bestand uit in de hoofdmap van winkelbaskets, naast package.json.
2. Vervang bestaande bestanden. Behoud .env, public en alle andere projectbestanden.
3. Publiceer de wijziging via je gebruikelijke Git/Vercel-workflow.
4. Ga naar Beheer > Nieuwsbrief > Nieuwsbrief maken.

Er is geen nieuwe Prisma-migratie, npm-package of omgevingsvariabele nodig.
De editor gebruikt dezelfde body-kolom met een versieherkenbare, gestructureerde
tekstindeling. Oude concepten met platte tekst blijven bewerkbaar en verzendbaar.

## Een nieuwsbrief maken
- Vul het onderwerp en de titel in.
- Schrijf in het witte document. Selecteer tekst om deze vet, cursief,
  onderstreept of doorgestreept te maken. Kies normale tekst, koppen,
  citaat, uitlijning of lijsten via de werkbalk.
- Kies Afbeelding om een foto van computer of telefoon in de tekst te plaatsen.
  Zet de cursor op de gewenste plaats. De URL-knop ondersteunt een bestaande
  openbare HTTPS-afbeelding. Er kunnen maximaal 20 afbeeldingen worden gebruikt.
- Klik een afbeelding aan om de verwijderknop te zien. Emoji's kies je via
  het smiley-icoon. Voeg optioneel tekstlinks en de bestaande actieknop toe.
- Rechts staat het e-mailvoorbeeld, op mobiel onder de editor.
- Sla het concept op, verstuur eerst een testmail naar het ingelogde
  beheerdersadres en controleer de weergave. Verzenden naar de echte
  abonnees blijft een aparte bevestigde actie.

## Afbeeldingen
De upload gebruikt de bestaande Supabase product-image bucket, onder
newsletter/ (gescheiden van productfoto's), via een beheerder-only endpoint.
Foto's worden verkleind en omgezet naar JPEG. Ze staan openbaar zodat
e-mailontvangers ze kunnen laden. Gebruik uitsluitend foto's die je
openbaar mag delen. Ook na het uit de editor verwijderen van een foto
blijft het bestand bewaard zodat eerdere verzonden nieuwsbrieven blijven werken.
Sommige mailprogramma's laden externe foto's pas na toestemming van de ontvanger.

## Controle
De bestaande Resend-verzending, abonnees, opt-in, uitschrijflinks,
kassa en webshopproducten worden niet gewijzigd.
De server bouwt de HTML uitsluitend uit toegestane opmaak en HTTPS-links.
Geplakte tekst wordt als platte tekst ingevoegd, niet als onbewerkte HTML.

Tests:
    node --import tsx --test scripts/newsletter-editor.test.ts scripts/newsletter.test.ts scripts/newsletter-signup.test.ts
    npx tsc --noEmit

De 12 geautomatiseerde tests en TypeScript-controle zijn geslaagd.
De live foto-upload en echte Resend-bezorging zijn niet uitgevoerd.
De lokale interactieve browsertest kon niet worden uitgevoerd omdat
Chromium niet beschikbaar bleek. Controleer daarom de werkbalk,
foto-upload en testmail eerst in je eigen browser.
