import {discountQrPng} from "./discount-qr";
import {escapeHtml} from "./newsletter-rules";
import {formatGiftCents} from "./gift-card-rules";
import {renderReceiptPdf,type ReceiptSale} from "./receipt-pdf";

export type MailContent={subject:string;html:string;text?:string;attachments?:{filename:string;content:string;content_id?:string}[]};
type Amount=number|string|{toString():string};
type OrderMail={orderNumber:string;items:{quantity:number;productName:string;variantLabel:string|null;lineTotal:Amount}[];subtotal:Amount;discountTotal:Amount;shippingTotal:Amount;total:Amount;giftPaidCents:number;fulfillmentMethod:string};
function euro(v:unknown){return `€ ${Number(v).toFixed(2).replace(".",",")}`}
function shell(title:string,body:string){return `<div style="font-family:Arial,sans-serif;background:#f7f4ef;padding:28px"><div style="max-width:620px;margin:auto;background:white;border-radius:16px;padding:30px;border-top:5px solid #c8a06a"><h1 style="margin-top:0">${title}</h1>${body}<p style="color:#756b60;margin-top:28px">Baskets4areason · Zele</p></div></div>`}
export function welcomeMail(firstName:string):MailContent{return {subject:"Welkom bij Baskets4areason",html:shell(`Welkom, ${escapeHtml(firstName)}!`,`<p>Je klantenaccount is aangemaakt. Je kunt voortaan je bestellingen en status opvolgen via Mijn account.</p>`)}}
export function paidMail(o:OrderMail):MailContent{
 const items=o.items.map(i=>`<li>${i.quantity}× ${escapeHtml(i.productName)} ${i.variantLabel?`<small>(${escapeHtml(i.variantLabel)})</small>`:""} — ${euro(i.lineTotal)}</li>`).join("");
 return {subject:`Bestelling ${o.orderNumber} bevestigd`,html:shell("Bedankt voor je bestelling",`<p>We hebben je betaling ontvangen.</p><p><strong>${escapeHtml(o.orderNumber)}</strong></p><ul>${items}</ul><p>Subtotaal: ${euro(o.subtotal)}<br/>Korting: ${euro(o.discountTotal)}<br/>Levering: ${euro(o.shippingTotal)}<br/><strong>Totaal: ${euro(o.total)}</strong>${o.giftPaidCents?`<br/>Betaald met cadeaubon: ${euro(o.giftPaidCents/100)}<br/>Overige betaling: ${euro(Number(o.total)-o.giftPaidCents/100)}`:""}</p><p>${o.fulfillmentMethod==="PICKUP"?"Je ontvangt nog een bericht zodra je bestelling klaarstaat voor afhaling.":"We houden je op de hoogte zodra je bestelling verzonden wordt."}</p>`)};
}
export function readyMail(o:{orderNumber:string;fulfillmentMethod:string}):MailContent{
 const subject=o.fulfillmentMethod==="PICKUP"?`Bestelling ${o.orderNumber} staat klaar`:`Bestelling ${o.orderNumber} is verzonden`;
 const body=o.fulfillmentMethod==="PICKUP"?"Je bestelling staat klaar voor afhaling in Zele.":"Je bestelling is verzonden.";
 return {subject,html:shell(escapeHtml(subject),`<p>${body}</p><p><strong>${escapeHtml(o.orderNumber)}</strong></p>`)};
}
export function giftMail(amountCents:number,code:string,expiresAt:Date):MailContent{
 const date=new Intl.DateTimeFormat("nl-BE",{dateStyle:"long",timeZone:"Europe/Brussels"}).format(expiresAt);
 return {subject:"Jouw Baskets4areason-cadeaubon",html:shell("Jouw Baskets4areason-cadeaubon",`<p>Veel plezier met je cadeaubon!</p><p style="font-size:30px;font-weight:bold">${formatGiftCents(amountCents)}</p><p>Jouw code:</p><p style="font-size:20px;letter-spacing:1px;font-weight:bold">${escapeHtml(code)}</p><p>Geldig tot ${date}. Gebruik de code in de checkout van onze webshop of in de fysieke winkel in Zele. Je kunt je saldo in meerdere aankopen gebruiken.</p>`)};
}
function link(label:string,url:string|null){return url?'<a href="'+escapeHtml(url)+'">'+label+'</a>':'<span style="color:#777">'+label+' (test – niet actief)</span>'}
export async function newsletterPromoMail(code:string,unsubscribeUrl:string|null,test=false):Promise<MailContent>{
 const qr=await discountQrPng(code,test);
 return {subject:"Welkom! Jouw 10% kortingscode van Baskets4areason",html:shell("Bedankt voor je inschrijving!",`<p>Je bent ingeschreven voor onze nieuwsbrief. Als welkomstcadeau ontvang je <strong>10% korting</strong> op je winkelmand, online of in onze fysieke winkel.</p><p style="text-align:center"><img src="cid:discount-qr" width="240" height="240" alt="QR-code van je kortingsbon" style="display:block;margin:auto;max-width:100%;height:auto"/></p><p style="text-align:center;font-size:20px;letter-spacing:1px;font-weight:bold;overflow-wrap:anywhere">${escapeHtml(code)}</p><p>Eenmalig geldig tot en met 30 januari 2027. Korting op artikelen, niet op leveringskosten of aankoop van een cadeaubon. Niet combineerbaar met een andere kortingscode of puntenbeloning.</p><p>Vul de code in tijdens het online afrekenen, of laat de QR-code scannen aan de kassa. Als de afbeelding niet zichtbaar is, gebruik dan de geschreven code.</p><p>${link("Uitschrijven voor de nieuwsbrief",unsubscribeUrl)}</p>`),attachments:[{filename:test?"TEST-Kortingsbon-QR.png":"Kortingsbon-QR.png",content:qr.toString("base64"),content_id:"discount-qr"}]};
}
export function newsletterConfirmMail(url:string|null):MailContent{return {subject:"Bevestig je inschrijving bij Baskets4areason",html:'<p>Je vroeg aan om onze nieuwsbrief te ontvangen.</p><p>'+link("Bevestig mijn inschrijving",url)+'</p><p>Deze link is 48 uur geldig. Niet aangevraagd? Negeer deze mail.</p>'}}
export function loyaltyConfirmMail(url:string|null):MailContent{return {subject:"Jouw digitale klantenkaart – Baskets4areason",html:'<p>Open je persoonlijke digitale klantenkaart via onderstaande link. Geen app nodig!</p><p>'+link("Mijn klantenkaart openen",url)+'</p><p>De bevestigingslink is één uur geldig. Niet aangevraagd? Negeer deze mail.</p>'}}
export function loyaltyPermanentMail(url:string|null):MailContent{return {subject:"Bewaar je digitale Baskets4areason-klantenkaart",html:'<p>Je klantenkaart is klaar! Bewaar deze mail om je huidige puntensaldo op elk moment te openen.</p><p>'+link("Mijn digitale klantenkaart",url)+'</p><p>Je kunt de kaart aan Google Wallet toevoegen zodra deze beschikbaar is, of als snelkoppeling bewaren. Houd je persoonlijke link privé.</p>'}}
export function receiptMail(sale:ReceiptSale,test=false):MailContent{
 return {subject:"Jouw kassaticket – Baskets4areason",text:"Bedankt voor je aankoop bij Baskets4areason! Je kassaticket vind je als PDF in de bijlage.",html:"<p>Bedankt voor je aankoop bij <strong>Baskets4areason</strong>!</p><p>Je kassaticket vind je als PDF in de bijlage.</p><p>Graag tot binnenkort!</p><p>Baskets4areason · Zele</p>",attachments:[{filename:(test?"TEST-Kassaticket-":"Kassaticket-")+sale.saleNumber.replace(/[^A-Za-z0-9_-]/g,"-")+".pdf",content:renderReceiptPdf(sale,test).toString("base64")}]};
}
