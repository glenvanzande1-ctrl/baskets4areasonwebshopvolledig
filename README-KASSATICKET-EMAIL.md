# Kassaticket afdrukken of versturen per e-mail

## Installatie
Deze update is gebaseerd op de meest recente versie van Baskets4aReason, inclusief de camera-scanner in de kassa. Pak de ZIP uit in je projectmap, behoud de mappenstructuur en vervang de overeenkomstige bestanden. Push naar GitHub en laat Vercel opnieuw deployen.

Er zijn geen nieuwe npm-pakketten, Supabase-migraties of nieuwe API-sleutels nodig. De bestaande Resend-instellingen moeten wel correct staan in Vercel:
- RESEND_API_KEY
- EMAIL_FROM (geverifieerde afzender bij Resend)

## Gebruik
1. Reken af zoals vroeger (cash, kaart/SumUp, of cadeaubon). Pas na bevestiging van de verkoop verschijnt de pop-up Kassaticket.
2. Afdrukken: opent de bestaande printdialoog voor de Epson/andere printer. Het afdrukbare ticket behoudt de bestaande opmaak.
3. E-mail: voer het e-mailadres van de klant in, controleer het en tik Kassaticket versturen. De klant krijgt de bon als echte PDF-bijlage. De melding verschijnt nadat Resend de e-mail aanvaard heeft; dit is geen garantie dat de mail niet in spam terechtkomt.
4. Tik op Nieuwe verkoop om verder te werken. Geen ticket nodig? Kies Geen ticket · Nieuwe verkoop.
5. Via Kassahistoriek > Bon kun je alsnog afdrukken of mailen. Een geannuleerde verkoop kan niet gemaild worden; voor geretourneerde verkopen wordt de oorspronkelijke verkoopbon als zodanig gemarkeerd in de PDF.

## PDF en veiligheid
- De PDF wordt server-side samengesteld met uitsluitend de daadwerkelijk opgeslagen verkoopgegevens (geen bedragen uit de browser). Een 80 mm breed digitaal ticket met tekstlogo/bedrijfsnaam, adres, bonnummer, datum in Belgische tijd, regels, BTW, betaalmethode, korting en punten. Lange tickets kunnen over meerdere pagina's lopen. EUR wordt als valuta vermeld. De standaard PDF-fonts ondersteunen Nederlandse/West-Europese tekens; niet-ondersteunde tekens vallen terug op eenvoudige tekens. De bestaande papieren bon behoudt de beeldlogo-opmaak.
- E-mail versturen wijzigt geen verkopen, voorraad of betaling. Het ingevoerde adres wordt niet toegevoegd aan klanten of nieuwsbrief. Het adres en ticket gaan wel naar de bestaande e-mailprovider Resend.
- De API vereist een personeelslogin. Dezelfde verzendpoging wordt met een idempotency key bij Resend ingediend; bij een netwerkfout dezelfde poging opnieuw proberen. Een nieuwe, bewuste verzending kan vanuit de historiek. Bij een fout blijft het ticket beschikbaar voor afdrukken. De testbon blijft automatisch afdrukken zoals vroeger.

## Controleren na deployment
Rond een toegestane testverkoop af en controleer de pop-up. Test afdrukken met de Epson. Open de bon opnieuw via historiek, mail naar je eigen adres en controleer de PDF en eventuele spammap. Test ook een fout adres en herstel na een verzendprobleem. Lokale tests gebruikten synthetische verkoopdata en een nagebootste Resend-response; er werd geen echte klantmail of betaling verstuurd.
