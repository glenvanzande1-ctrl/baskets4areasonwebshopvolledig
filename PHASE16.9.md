# PHASE 16.9 — POS kassa layout + vrije verkoop

## Wat is aangepast

### 1. Nieuwe kassa-look voor `/pos`
- Bovenaan een echte kassa-header met het **Baskets4areason-logo**.
- Overzichtskaarten voor:
  - verkopen vandaag
  - omzet vandaag
  - ingelogde gebruiker
- Snelle actiebalk met links naar:
  - testbon
  - retour
  - historiek
  - beheer

### 2. Meer POS-achtige invoer
- Zoek/scangebied kreeg een compactere kassa-indeling.
- Extra sneltoetsen toegevoegd voor:
  - vrije verkoop
  - snel bedrag
  - resultaten tonen
- Layout is geoptimaliseerd voor **iPad én desktop**.

### 3. Vrij item / vrije verkoop toegevoegd
Je kunt nu ook een artikel verkopen dat nog niet in het systeem staat.

Nieuw gedrag:
- knop **Vrij item** op de POS-pagina
- modal voor:
  - productnaam
  - prijs
  - aantal
  - btw
  - categorie (optioneel)
- systeem maakt automatisch een **interne code** aan als er geen barcode is
- het artikel wordt daarna meteen toegevoegd aan de actieve verkoop
- vrije verkoopproducten worden aangemaakt met **onbeperkte voorraad**

### 4. Snelle bedragknoppen
In de vrije verkoop zitten nu ook bedrag-sneltoetsen:
- €5
- €10
- €15
- €20
- €25
- €50

## Belangrijkste bestanden
- `app/pos/page.tsx`
- `components/PosRegister.tsx`
- `app/globals.css`

## Deploy
Zoals gewoonlijk:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npm run build
```

Er is **geen nieuwe Prisma migration** nodig voor deze fase.
