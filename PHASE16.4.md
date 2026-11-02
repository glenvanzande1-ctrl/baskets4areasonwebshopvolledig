# Fase 16.4 — Epson TM-T20IV automatische kassabon

Na een geslaagde kassaverkoop stuurt de POS nu door naar de bon met `?print=1`. De bonpagina opent daarna automatisch de systeem-printdialoog. De queryparameter wordt direct verwijderd, zodat verversen of later heropenen vanuit Historiek niet opnieuw automatisch print.

## Epson / 80 mm
De bon is geoptimaliseerd voor 80 mm thermisch papier via print-CSS en een `@page` van 80 mm.

## Belangrijk op iPad
Een gewone webbrowser mag om veiligheidsredenen niet zonder interactie stil naar een lokale printer afdrukken. Deze versie opent daarom automatisch de iPadOS-printdialoog na een succesvolle transactie. Kies de Epson TM-T20IV als printer en druk af. Een volledig stille/zero-click print kan worden toegevoegd wanneer de printer via Ethernet bereikbaar is en jouw TM-T20IV-uitvoering ePOS-Print ondersteunt, of via een native iPad-wrapper met Epson SDK.

## Handmatig opnieuw afdrukken
De bonpagina houdt ook de knop **Bon opnieuw afdrukken**.
