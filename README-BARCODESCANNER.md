# Barcode scannen met je smartphone

## Update installeren
Deze update is gebaseerd op het bestaande Baskets4aReason-project na de SumUp-update.
Pak de bestanden uit in je projectmap, behoud de mappenstructuur en overschrijf de bestaande bestanden. Je .env blijft behouden. Voer in PowerShell in de projectmap uit:

```powershell
npm install
```

Herstart of deploy de webshop opnieuw (bij Vercel commit/push van de gewijzigde bestanden, inclusief package.json en package-lock.json). Deze update vereist geen nieuwe Supabase-migratie en geen nieuwe API-sleutel.

## Gebruik
1. Open je webshop via HTTPS op je telefoon en log in als beheerder.
2. Ga naar Beheer > Snel productbeheer > Nieuw product, of wijzig een bestaand product.
3. Tik naast Barcode op Scannen.
4. Sta cameratoegang toe. De achtercamera wordt bij voorkeur gebruikt.
5. Houd de barcode volledig in beeld, met voldoende licht en zonder reflecties. Zodra hij wordt gelezen, sluit de scanner en verschijnt de code in het veld. Controleer de code.
6. Sla het product op.

Dezelfde scanknop is beschikbaar bij elke variant in uitgebreid productbeheer. Het gewone tekstveld blijft beschikbaar voor manueel invoeren en bestaande barcodescanners. Lezen van een foto is eveneens mogelijk.

## Troubleshooting
- Open de echte HTTPS-webshop, niet een onbeveiligd lokaal IP-adres. Een browser vraagt toestemming voor de camera.
- Bij geweigerde toegang: controleer Safari/Chrome-site-instellingen. Kies anders Scan een foto of typ de barcode zelf.
- De scanner werkt lokaal op het toestel. Er worden geen camerabeelden geüpload of bewaard.
- Het wijzigen van de camera Permissions-Policy in next.config.ts is nodig voor de twee productbeheerpagina's. Op andere pagina's blijft toegang geblokkeerd.
- ZXing leest gangbare EAN, UPC en Code 128/39/93/ITF/Codabar-labels. Code 128 met voorloopnullen is getest; de scanner verandert de gelezen tekst niet.
- Test live op iPhone/Android na deployment; er is geen echte telefoon aangesloten geweest bij de lokale softwaretests.
