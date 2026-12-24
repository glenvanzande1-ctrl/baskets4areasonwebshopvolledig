import {resendFetch} from "@/lib/resend-transport";
import { prisma } from "@/lib/db";
import {welcomeMail,paidMail,readyMail,giftMail,type MailContent} from "@/lib/email-templates";
async function send(to:string,{subject,html}:MailContent){
 const key=process.env.RESEND_API_KEY; const from=process.env.EMAIL_FROM; if(!key||!from){console.info(`[email skipped] ${subject} -> ${to}`);return false}
 const r=await resendFetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},body:JSON.stringify({from,to:[to],subject,html})});
 if(!r.ok){console.error("Email failed",await r.text());return false} return true;
}
export async function sendWelcomeEmail(customer:{email:string;firstName:string}){return send(customer.email,welcomeMail(customer.firstName))}
export async function sendOrderPaidEmail(orderId:string){
 const o=await prisma.order.findUnique({where:{id:orderId},include:{items:true}}); if(!o||o.confirmationEmailSentAt)return;
 const ok=await send(o.customerEmail,paidMail(o));
 if(ok)await prisma.order.update({where:{id:orderId},data:{confirmationEmailSentAt:new Date()}});
}
export async function sendOrderReadyEmail(orderId:string){
 const o=await prisma.order.findUnique({where:{id:orderId}});if(!o||o.readyEmailSentAt)return;
 const ok=await send(o.customerEmail,readyMail(o));if(ok)await prisma.order.update({where:{id:orderId},data:{readyEmailSentAt:new Date()}});
}

export async function sendGiftCardEmail(id:string, resend=false) {
 const card=await prisma.giftCard.findUnique({where:{id}});
 if(!card||card.status!=="ACTIVE"||!card.expiresAt||card.expiresAt<=new Date()||(!resend&&card.emailSentAt))return !!card?.emailSentAt;
 const {decryptGiftCode}=await import("@/lib/gift-cards");
 const code=decryptGiftCode(card.codeEncrypted);
 const key=process.env.RESEND_API_KEY, from=process.env.EMAIL_FROM;
 if(!key||!from)return false;
 const r=await resendFetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json","Idempotency-Key":resend?`gift-${id}-${crypto.randomUUID()}`:`gift-${id}`},body:JSON.stringify({from,to:[card.recipientEmail],...giftMail(card.amountCents,code,card.expiresAt)})});
 if(!r.ok)return false;
 await prisma.giftCard.update({where:{id},data:{emailSentAt:new Date()}});
 return true;
}
