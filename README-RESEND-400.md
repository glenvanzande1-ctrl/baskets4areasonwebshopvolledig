# E-mailtestmodus – diagnose HTTP 400

Werk uitsluitend het bestaande project bij nadat de e-mailtestmodus geïnstalleerd is. Pak de ZIP uit in winkelbaskets, behoud de mappenstructuur, push naar GitHub en laat Vercel opnieuw deployen. Geen migratie, nieuw pakket of nieuwe omgevingsvariabele nodig.

De testpagina toont nu de specifieke Resend-fout (indien Resend die teruggeeft), met API-sleutels afgeschermd. De configuratiecontrole signaleert ook letterlijke aanhalingstekens rondom RESEND_API_KEY en EMAIL_FROM/NEWSLETTER_FROM, zoals soms gebeurt bij het overnemen van .env-waarden in Vercel.

Controleer eerst een Welkom-test zonder bijlage en daarna Kassaticket met PDF. In het Resend-dashboard > Logs kun je de mislukte POST /emails-aanvraag openen en de Response bekijken. Deel alleen de fouttekst, geen API-sleutels of headers. Controleer in Vercel de Production-variabelen RESEND_API_KEY en EMAIL_FROM. Als baskets4areason.be als verzenddomein geverifieerd is in Resend, kan de afzender bijvoorbeeld Baskets4areason <info@baskets4areason.be> zijn (in Vercel zonder extra omringende aanhalingstekens). Bij een geverifieerd subdomein moet de afzender dat subdomein gebruiken. Pas alleen aan wat de foutmelding aangeeft; deploy na variabelewijzigingen opnieuw.

Deze update maakt geen betalingen, bonnetjes in de database of Billit-facturen aan. De werkelijke oorzaak van HTTP 400 is pas vastgesteld wanneer de specifieke Resend-fout zichtbaar is. Vier automatische tests geslaagd; de echte Resend-accountconfiguratie is niet beschikbaar in de ontwikkelomgeving.
