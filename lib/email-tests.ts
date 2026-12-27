import {welcomeMail,paidMail,readyMail,giftMail,receiptMail,newsletterPromoMail,loyaltyConfirmMail,loyaltyPermanentMail,type MailContent} from "./email-templates";
import {newsletterHtml} from "./newsletter-rules";
import {giftExpiry} from "./gift-card-rules";
import type {EmailTestType} from "./email-test-types";
import {resendFetch} from "./resend-transport";
import {isTestMode,testMailAddress} from "./environment";

// No order, customer, payment or accounting modules: examples are generated entirely in memory.
export async function exampleMail(type:EmailTestType,now=new Date("2026-12-24T10:00:00Z")):Promise<MailContent>{
 const order={orderNumber:"TEST-0001",fulfillmentMethod:"PICKUP",items:[{quantity:1,productName:"Voorbeeld geschenkmand",variantLabel:"Standaard",lineTotal:25}],subtotal:25,discountTotal:0,shippingTotal:0,total:25,giftPaidCents:0};
 let mail:MailContent;
 switch(type){
  case "receipt":mail=receiptMail({saleNumber:"TEST-0001",createdAt:now,status:"COMPLETED",paymentMethod:"CARD",total:25,loyaltyDiscountCents:0,giftPaidCents:0,cashReceived:null,changeDue:null,loyaltyCardId:null,loyaltyEarnPoints:0,loyaltySpendPoints:0,user:{firstName:"Testkassier"},items:[{productName:"Voorbeeld geschenkmand",variantLabel:"Standaard",quantity:1,unitPrice:25,taxPercentage:21,taxAmount:4.34,lineTotal:25}]},true);break;
  case "order-paid":mail=paidMail(order);break;
  case "order-ready":mail=readyMail(order);break;
  case "order-shipped":mail=readyMail({...order,fulfillmentMethod:"DELIVERY"});break;
  case "gift":mail=giftMail(2500,"TEST-NIET-GELDIG",giftExpiry(now));break;
  case "welcome":mail=welcomeMail("Testklant");break;
  case "newsletter-confirm":mail=await newsletterPromoMail("TEST-NIET-GELDIG",null,true);break;
  case "newsletter":mail={subject:"Een kleine verrassing van Baskets4areason",html:newsletterHtml({subject:"Een kleine verrassing van Baskets4areason",title:"Ontdek onze geschenkmanden",body:"Verras iemand met een heerlijke geschenkmand. Dit is een fictieve nieuwsbrief om de opmaak te controleren.",imageUrl:"",actionLabel:"",actionUrl:""},null)};break;
  case "loyalty-confirm":mail=loyaltyConfirmMail(null);break;
  case "loyalty-permanent":mail=loyaltyPermanentMail(null);break;
  default:throw new Error("Onbekend e-mailtype.");
 }
 const notice="TESTMAIL – fictieve gegevens. Geen geldige aankoop, cadeaubon of inschrijving.";
 return {...mail,subject:"[TEST] "+mail.subject,html:'<div style="background:#fff0d2;border:1px solid #d5ab5c;padding:12px;font:700 13px Arial;color:#644711">'+notice+'</div>'+mail.html,...(mail.text?{text:notice+"\n\n"+mail.text}:{})};
}
export function emailTestConfigured(type:EmailTestType){
 const marketing=type.startsWith("newsletter")||type.startsWith("loyalty");
 const from=(marketing?(process.env.NEWSLETTER_FROM||process.env.EMAIL_FROM):process.env.EMAIL_FROM)?.trim();
 return {key:process.env.RESEND_API_KEY?.trim(),from};
}
// Keep only the provider's error fields, not its raw response or headers.
export function describeResendError(status:number,data:unknown,key:string){
 const d=data&&typeof data==="object"?data as {name?:unknown;message?:unknown}:null;
 const raw=typeof d?.message==="string"?d.message:"";
 const clean=(value:string)=>value.split(key).join("[API-sleutel verborgen]")
  .replace(/\bre_[A-Za-z0-9_-]+/gi,"[API-sleutel verborgen]")
  .replace(/Bearer\s+[^\s,;]+/gi,"Bearer [verborgen]")
  .replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,400);
 const name=typeof d?.name==="string"&&/^[a-z_]{1,60}$/.test(d.name)?clean(d.name):"";
 return "Resend HTTP "+status+(name?" ("+name+")":"")+(raw?": "+clean(raw):". Geen specifieke fouttekst ontvangen. Controleer Resend > Logs.");
}

export async function sendExampleMail(type:EmailTestType,email:string,idempotency:string){
 const {key,from}=emailTestConfigured(type);
 if(!key||!from)return {ok:false as const,status:503,error:"Resend is niet volledig ingesteld. Controleer RESEND_API_KEY en EMAIL_FROM."};
 if(/^["']|["']$/.test(key))return {ok:false as const,status:503,error:"RESEND_API_KEY bevat letterlijke aanhalingstekens. Verwijder deze in Vercel en deploy opnieuw."};
 if(/^(["']).*\1$/.test(from))return {ok:false as const,status:503,error:"EMAIL_FROM/NEWSLETTER_FROM bevat aanhalingstekens rond de volledige waarde. Verwijder deze in Vercel en deploy opnieuw."};
 if(isTestMode()&&!testMailAddress())return {ok:false as const,status:503,error:"Deze afzonderlijke testinstallatie vereist TEST_EMAIL_TO."};
 const recipient=isTestMode()?testMailAddress()!:email;
 const result=await resendFetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":idempotency},signal:AbortSignal.timeout(15000),body:JSON.stringify({from,to:[recipient],...await exampleMail(type)})});
 const data=await result.json().catch(()=>null);
 if(!result.ok||typeof data?.id!=="string")return {ok:false as const,status:502,error:describeResendError(result.status,data,key)};
 return {ok:true as const,recipient,id:data.id as string};
}
