export const emailTestTypes=[
 {id:"receipt",label:"Kassaticket",description:"Aankoop van € 25,00 met PDF-bijlage."},
 {id:"order-paid",label:"Bestelling betaald",description:"Bevestiging van een fictieve webshopbestelling."},
 {id:"order-ready",label:"Bestelling klaar voor afhaling",description:"Melding aan de klant dat de bestelling klaarstaat."},
 {id:"order-shipped",label:"Bestelling verzonden",description:"Verzendbevestiging voor levering."},
 {id:"gift",label:"Cadeaubon",description:"€ 25,00 met een ongeldige voorbeeldcode."},
 {id:"welcome",label:"Welkom",description:"Bevestiging van een nieuw klantenaccount."},
 {id:"newsletter-confirm",label:"Nieuwsbrief – welkomstkorting",description:"10% korting met een ongeldige voorbeeldcode en QR-code."},
 {id:"newsletter",label:"Nieuwsbrief – voorbeeld",description:"Voorbeeld van een gewone nieuwsbrief."},
 {id:"loyalty-confirm",label:"Klantenkaart – bevestiging",description:"Aanvraag van een digitale klantenkaart."},
 {id:"loyalty-permanent",label:"Klantenkaart – bewaren",description:"Mail met de digitale klantenkaart (link uitgeschakeld)."},
] as const;
export type EmailTestType=(typeof emailTestTypes)[number]["id"];
