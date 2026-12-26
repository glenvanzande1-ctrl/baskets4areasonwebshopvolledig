# Newsletter — afbeeldingsgrootte

Deze update bouwt voort op de Word-achtige nieuwsbriefeditor. Pak het ZIP-bestand uit in de hoofdmap van winkelbaskets, naast package.json, en vervang de bestanden. Publiceer vervolgens opnieuw.

1. Ga naar Beheer > Nieuwsbrief > Nieuwsbrief maken.
2. Upload een afbeelding of voeg een afbeeldingslink toe.
3. Klik de afbeelding in het document aan. Er verschijnt een kader met de afbeeldingsinstellingen boven het document.
4. Kies 25%, 50%, 75% of 100%, of verplaats de schuifregelaar (10–100%). De hoogte wordt automatisch aangepast; het originele bestand verandert niet.
5. Bewaar het concept of stuur een testmail. De gekozen breedte wordt per afbeelding opgeslagen en gebruikt in het e-mailvoorbeeld en de verzonden HTML. Afbeeldingen schalen mee op kleine schermen; sommige e-mailclients kunnen de stijl anders weergeven.

Bestaande afbeeldingen in de Word-editor zonder breedte blijven 100%. De aparte oude omslagafbeelding uit de eerste nieuwsbriefversie is niet gewijzigd; voeg die als inline afbeelding toe om haar te kunnen schalen. Geen nieuwe databasekolom, migratie of npm-pakket nodig.

De geautomatiseerde nieuwsbrief-tests controleren ook de opgeslagen breedtes en veilige HTML-generatie. De interactieve browserweergave en live verzending zijn niet getest in deze omgeving.
