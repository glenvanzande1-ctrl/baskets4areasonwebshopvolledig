import { createHash, createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { giftAvailable, giftExpiry, giftTender, GIFT_MIN_CENTS, GIFT_MAX_CENTS } from "@/lib/gift-card-rules";

type Db = Prisma.TransactionClient;
const invalid = "Cadeaubon is ongeldig, verlopen, geblokkeerd of heeft geen beschikbaar saldo.";
function normalized(code:string) { return code.trim().toUpperCase().replace(/[-\s]/g,""); }
export function isGiftCode(code?:string) { return !!code && normalized(code).startsWith("B4AGC"); }
function hash(code:string) { return createHash("sha256").update(normalized(code)).digest("hex"); }
function secret() {
  const key = process.env.GIFT_CARD_SECRET || process.env.AUTH_SECRET;
  if (!key || key.length < 32) throw new Error("GIFT_CARD_SECRET of AUTH_SECRET ontbreekt.");
  return createHash("sha256").update("b4a-gift-v1:"+key).digest();
}
function encrypt(code:string) {
  const iv=randomBytes(12), cipher=createCipheriv("aes-256-gcm",secret(),iv);
  const data=Buffer.concat([cipher.update(code,"utf8"),cipher.final()]);
  return [iv,cipher.getAuthTag(),data].map(x=>x.toString("base64url")).join(".");
}
export function decryptGiftCode(encrypted:string) {
  const [iv,tag,data]=encrypted.split(".").map(x=>Buffer.from(x,"base64url"));
  const decipher=createDecipheriv("aes-256-gcm",secret(),iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data),decipher.final()]).toString("utf8");
}

export async function makeGiftCard(input:{
  requestKey:string; amountCents:number; recipientEmail:string; recipientName?:string;
  source:"POS"|"ONLINE"; staffId?:string; customerId?:string; paymentMethod?:"CARD"|"CASH";
}) {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents < GIFT_MIN_CENTS || input.amountCents > GIFT_MAX_CENTS) throw new Error("Kies een bedrag van € 1 tot € 1.000.");
  const email=input.recipientEmail.trim().toLowerCase();
  const existing=await prisma.giftCard.findUnique({where:{requestKey:input.requestKey}});
  if(existing){
    if(existing.source!==input.source || existing.customerId!==(input.customerId??null) || existing.staffId!==(input.staffId??null) || existing.amountCents!==input.amountCents || existing.recipientEmail!==email || (input.source==="POS" && existing.paymentMethod!==(input.paymentMethod??null)) || existing.recipientName!==(input.recipientName?.trim()||null))throw new Error("Deze aanvraag is al in gebruik.");
    return existing;
  }
  const code="B4A-GC-"+randomBytes(12).toString("hex").toUpperCase().match(/.{4}/g)!.join("-");
  const now=new Date(), pos=input.source==="POS";
  return prisma.$transaction(async tx=>{
    const card=await tx.giftCard.create({data:{
      requestKey:input.requestKey,codeHash:hash(code),codeEncrypted:encrypt(code),codeLast4:code.slice(-4),
      recipientEmail:email,recipientName:input.recipientName?.trim()||null,amountCents:input.amountCents,
      balanceCents:pos?input.amountCents:0,source:input.source,staffId:input.staffId,customerId:input.customerId,
      paymentMethod:input.paymentMethod, status:pos?"ACTIVE":"PENDING",paidAt:pos?now:null,expiresAt:pos?giftExpiry(now):null
    }});
    if(pos)await tx.auditLog.create({data:{userId:input.staffId,action:"GIFT_CARD_ISSUED",entityType:"GiftCard",entityId:card.id,metadata:{amountCents:card.amountCents,paymentMethod:input.paymentMethod}}});
    return card;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}

export async function getGiftBalance(code:string,db:Db=prisma) {
  if(!isGiftCode(code)||code.length>100)throw new Error(invalid);
  const card=await db.giftCard.findUnique({where:{codeHash:hash(code)}});
  if(!card||giftAvailable(card)<=0)throw new Error(invalid);
  return {id:card.id,available:giftAvailable(card),expiresAt:card.expiresAt!};
}

// Atomically claim a portion of the balance. Used only within the purchase transaction.
export async function claimGift(tx:Db, code:string|undefined, totalCents:number, expectedCents:number|undefined) {
  if(!code?.trim())return null;
  const gift=await getGiftBalance(code,tx);
  const amount=giftTender(gift.available,totalCents);
  if(amount<=0||expectedCents!==amount)throw new Error("Het beschikbare cadeaubonsaldo of totaal is gewijzigd. Pas de code opnieuw toe.");
  return {id:gift.id,amount};
}

export async function recordGiftUse(tx:Db, claim:{id:string;amount:number}|null, target:{orderId:string}|{posSaleId:string}) {
  if(!claim)return;
  const card=await tx.giftCard.findUniqueOrThrow({where:{id:claim.id}});
  if(giftAvailable(card)<claim.amount)throw new Error("Onvoldoende beschikbaar cadeaubonsaldo.");
  const reserved="orderId" in target;
  const updated=await tx.giftCard.updateMany({where:{id:card.id,status:"ACTIVE",expiresAt:{gt:new Date()},balanceCents:card.balanceCents,reservedCents:card.reservedCents},data:reserved?{reservedCents:{increment:claim.amount}}:{balanceCents:{decrement:claim.amount}}});
  if(updated.count!==1)throw new Error("Cadeaubon is intussen gewijzigd. Probeer opnieuw.");
  await tx.giftCardUse.create({data:{giftCardId:card.id,...target,amountCents:claim.amount,status:reserved?"RESERVED":"CONSUMED"}});
}

export async function settleGiftOrder(tx:Db, orderId:string, paid:boolean) {
  const use=await tx.giftCardUse.findUnique({where:{orderId}});
  if(!use||use.status!=="RESERVED")return;
  const card=await tx.giftCard.findUniqueOrThrow({where:{id:use.giftCardId}});
  if(card.reservedCents<use.amountCents||card.balanceCents<use.amountCents)throw new Error("Cadeaubonreservering is inconsistent.");
  await tx.giftCard.update({where:{id:card.id},data:{reservedCents:{decrement:use.amountCents},...(paid?{balanceCents:{decrement:use.amountCents}}:{})}});
  await tx.giftCardUse.update({where:{id:use.id},data:{status:paid?"CONSUMED":"RELEASED"}});
}

export async function refundPosGift(tx:Db,posSaleId:string,refundCents:number) {
  const use=await tx.giftCardUse.findUnique({where:{posSaleId},include:{giftCard:true}});
  if(!use||use.status!=="CONSUMED")return 0;
  const amount=Math.min(refundCents,use.amountCents-use.refundedCents);
  if(amount<=0)return 0;
  if(!use.giftCard.expiresAt||use.giftCard.expiresAt<=new Date()||use.giftCard.status!=="ACTIVE")throw new Error("Cadeaubon verlopen of geblokkeerd. Laat de retour door de beheerder afhandelen.");
  await tx.giftCard.update({where:{id:use.giftCardId},data:{balanceCents:{increment:amount}}});
  await tx.giftCardUse.update({where:{id:use.id},data:{refundedCents:{increment:amount}}});
  return amount;
}
