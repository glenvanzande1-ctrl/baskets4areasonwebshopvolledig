import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { MolliePayment } from "@/lib/mollie";
import { giftExpiry } from "@/lib/gift-card-rules";
import { sendGiftCardEmail } from "@/lib/email";

export function paymentMetadata(payment:MolliePayment) {
 try { return typeof payment.metadata==="string" ? JSON.parse(payment.metadata) : payment.metadata||{}; } catch {return {};}
}
export async function applyGiftPayment(payment:MolliePayment) {
 const id=paymentMetadata(payment).giftCardId;
 if(typeof id!=="string")throw new Error("Onbekende cadeaubonbetaling.");
 const card=await prisma.$transaction(async tx=>{
  const c=await tx.giftCard.findUniqueOrThrow({where:{id}});
  if(c.source!=="ONLINE"||(c.providerPaymentId&&c.providerPaymentId!==payment.id)||payment.amount.currency!=="EUR"||Math.round(Number(payment.amount.value)*100)!==c.amountCents)throw new Error("Cadeaubonbetaling komt niet overeen.");
  if(c.paidAt)return c;
  const providerDate=payment.paidAt?new Date(payment.paidAt):null;
  const now=providerDate&&Number.isFinite(providerDate.getTime())&&providerDate<=new Date()?providerDate:new Date();
  const paid=payment.status==="paid";
  return tx.giftCard.update({where:{id},data:{
   providerPaymentId:payment.id,checkoutUrl:payment._links?.checkout?.href||c.checkoutUrl,
   ...(paid?{status:"ACTIVE" as const,paidAt:now,expiresAt:giftExpiry(now),balanceCents:c.amountCents,paymentMethod:payment.method||"MOLLIE"}:
   ["canceled","expired","failed"].includes(payment.status)?{status:"FAILED" as const}:{})
  }});
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 if(card.status==="ACTIVE"&&!card.emailSentAt){const sent=await sendGiftCardEmail(card.id).catch(()=>false);if(sent)return prisma.giftCard.findUniqueOrThrow({where:{id:card.id}});}
 return card;
}
