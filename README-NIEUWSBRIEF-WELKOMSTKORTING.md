# Baskets4aReason – nieuwsbriefactie 10%

## Installatie
Dit is een aanvullende update voor de bestaande webshop en kassa (inclusief de eerdere B2B- en klantenkaartupdate).

1. Maak een back-up van de projectbestanden en de Supabase-database.
2. Pak de ZIP uit en kopieer de bestanden met behoud van de mappenstructuur naar de bestaande projectmap. Overschrijf de overeenkomstige bestanden.
3. Zorg dat je bestaande database- en Resend-configuratie klopt. De actie gebruikt RESEND_API_KEY, NEWSLETTER_FROM (of EMAIL_FROM) en APP_URL (of NEXT_PUBLIC_APP_URL). APP_URL moet https://webshop.baskets4areason.be zijn in productie.
4. Open PowerShell in de projectmap en voer uit:
   ```powershell
   npx prisma generate
   npx prisma migrate deploy
   npm run build
   ```
   Stop als een migratie of build mislukt. Gebruik geen prisma migrate reset op productie.
5. Deploy de bijgewerkte webshop/kassa zoals gewoonlijk. Voer de migratie vóór de nieuwe applicatieversie uit.

## Webshop
- Op de homepage, productenlijst en productdetailpagina verschijnt de pop-up automatisch na korte tijd (desktop en mobiel).
- De bezoeker kan hem sluiten. Hij verschijnt niet elke pagina opnieuw in dezelfde browsersessie; na inschrijving onthoudt de browser dat lokaal.
- Na expliciete toestemming wordt het e-mailadres meteen ACTIVE. Er is geen activatiemail meer.
- Iedere unieke inschrijver kan gedurende de actie één persoonlijke code ontvangen, ook een bestaande abonnee die het formulier opnieuw invult. Dezelfde code geldt voor beide verkoopkanalen.
- De code geeft 10% korting op de productmand, inclusief btw (niet op leveringskosten of afzonderlijke cadeaubonaankopen). De code kan niet met een andere kortingscode of een puntenbeloning gecombineerd worden. Een cadeaubon als betaalmiddel blijft mogelijk.
- Geldigheid: tot en met 30 januari 2027, 23:59:59 Belgische tijd. Daarna verdwijnt de pop-up en blijft gewone nieuwsbriefinschrijving werken, zonder kortingscode.
- Een reeds afgemelde of vroeger onbevestigde abonnee wordt pas actief als die opnieuw inschrijft met toestemming. Er verandert niets aan oude lijsten zonder nieuwe inschrijving.
- Als Resend de kortingsmail niet bevestigt, blijft de inschrijving actief. De klant kan na 15 minuten opnieuw inschrijven met hetzelfde adres om dezelfde code opnieuw te laten versturen. Er komt geen nieuwe code.

## Kassa
1. Voeg artikelen toe aan de kassamand.
2. Vul de ontvangen code in bij Kortingscode en klik op toepassen.
3. Controleer het nieuwe totaal; rond af met cash of kaart (ook SumUp).
4. Na een geslaagde betaling is de code ook online onbruikbaar. Bij een definitief mislukte of geannuleerde betaalpoging wordt de code weer vrijgegeven. Een onzekere of lopende betaling houdt de code gereserveerd tot de betaalstatus is vastgesteld.
5. Op de bon en in het kortingsoverzicht wordt de korting opgenomen. Billit ontvangt de bedragen met korting en de bijbehorende btw via de bestaande integratie.

## Beheer en testen
- Onder Nieuwsbrieven ziet u de inschrijver direct als actief.
- Onder Kortingscodes ziet u de automatisch aangemaakte codes, gebruik en reserveringen. Het einde wordt in Belgische tijd getoond.
- Onder E-mailtestmodus kan u de nieuwe welkomst-/kortingsmail met fictieve code testen.
- Test op een testdatabase/testbetalingen: inschrijven met een nieuw adres, inbox/spam controleren, 10% korting in de checkout of kassa, definitief afronden en dezelfde code op het andere kanaal proberen. Test ook een geannuleerde betaling en opnieuw gebruik.
- De lokale geautomatiseerde tests gebruiken gesimuleerde diensten. Er zijn geen echte e-mails, betalingen of Billit-documenten aangemaakt bij het bouwen van deze update.
