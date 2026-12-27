import { Prisma, type PosSumUpAttempt } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { quotePosSale, type PosSaleInput } from "@/lib/pos";
import {reserveDiscount,settleDiscount} from "@/lib/discounts";
import { activity } from "@/lib/loyalty";
import { scheduleWalletSync } from "@/lib/google-wallet";
import { syncPosSaleToBillit } from "@/lib/billit";
import { sumupConfig,startSumupReader,SumUpError,findSumupTransaction,findSumupByReference,verifySumupTransaction,type SumUpTransaction } from "@/lib/sumup";

type Quote=Awaited<ReturnType<typeof quotePosSale>>;
const serializable={isolationLevel:Prisma.TransactionIsolationLevel.Serializable} as const;
const terminal=new Set(["PAID","FAILED","REJECTED"]);
const amount=(n:number)=>new Prisma.Decimal((n/100).toFixed(2));
const readerLock=(merchant:string,reader:string)=>merchant+":"+reader;
const quoteOf=(a:PosSumUpAttempt)=>a.quote as unknown as Quote;
const REF="SUMUP_POS";

export async function activeSumupAttempt() {
  const {merchantCode,readerId}=sumupConfig();
  return prisma.posSumUpAttempt.findUnique({where:{activeReader:readerLock(merchantCode,readerId)}});
}

export async function prepareSumupAttempt(input:PosSaleInput & {requestKey:string;expectedDueCents:number}) {
  const config=sumupConfig();
  const existing=await prisma.posSumUpAttempt.findUnique({where:{id:input.requestKey}});
  if(existing){if(existing.userId!==input.userId)throw new Error("Deze betaling hoort bij een andere medewerker.");return existing;}
  const attempt=await prisma.$transaction(async tx=>{
    const prior=await tx.posSumUpAttempt.findUnique({where:{id:input.requestKey}});
    if(prior){if(prior.userId!==input.userId)throw new Error("Ongeldige betaling.");return {attempt:prior,created:false};}
    if(await tx.posSale.findUnique({where:{requestKey:input.requestKey},select:{id:true}}))throw new Error("Deze verkoopreferentie is al geregistreerd.");
    const busy=await tx.posSumUpAttempt.findUnique({where:{activeReader:readerLock(config.merchantCode,config.readerId)}});
    if(busy)throw new Error("Er loopt al een SumUp-betaling. Controleer eerst die betaling.");
    const q=await quotePosSale(tx,input);
    if(q.remainingCents<=0||q.remainingCents!==input.expectedDueCents)throw new Error("Het bedrag is intussen gewijzigd of bedraagt nul. Controleer de winkelmand.");
    await reserveDiscount(tx,q.discount);
    // Reserve all tracked items, gift balance and spent loyalty points before any charge.
    // These are released only after a definitive failed/rejected transaction.
    for(const l of q.lines){
      if(!l.trackInventory||!l.variantId||!l.stockId)continue;
      await tx.inventoryStock.update({where:{id:l.stockId},data:{reserved:{increment:l.quantity}}});
      await tx.inventoryReservation.create({data:{variantId:l.variantId,locationId:q.locationId,quantity:l.quantity,referenceType:REF,referenceId:input.requestKey}});
    }
    if(q.gift){
      const gift=await tx.giftCard.findUniqueOrThrow({where:{id:q.gift.id}});
      if(gift.status!=="ACTIVE"||!gift.expiresAt||gift.expiresAt<=new Date()||gift.balanceCents-gift.reservedCents<q.gift.amount)throw new Error("Cadeaubonsaldo gewijzigd.");
      await tx.giftCard.update({where:{id:gift.id},data:{reservedCents:{increment:q.gift.amount}}});
    }
    if(q.loyalty?.spend)await activity(tx,q.loyalty.cardId,input.requestKey+":sumup-spend",-q.loyalty.spend,"REWARD",input.requestKey,input.userId);
    const fresh=await tx.posSumUpAttempt.create({data:{
      id:input.requestKey,userId:input.userId,merchantCode:config.merchantCode,readerId:config.readerId,activeReader:readerLock(config.merchantCode,config.readerId),
      callbackToken:randomBytes(32).toString("hex"),status:"SENDING",amountCents:BigInt(q.remainingCents),quote:JSON.parse(JSON.stringify(q)),
    }});
    return {attempt:fresh,created:true};
  },serializable);
  if(!attempt.created)return attempt.attempt;
  const a=attempt.attempt;
  // Solo's checkout endpoint has no documented client-supplied idempotency key.
  // Never resend an uncertain request, even after a timeout/reload.
  try{
    const checkout=await startSumupReader({merchantCode:a.merchantCode,readerId:a.readerId,amountCents:Number(a.amountCents),callbackUrl:config.base+"/api/sumup/webhook/"+a.callbackToken,id:a.id});
    await prisma.posSumUpAttempt.updateMany({where:{id:a.id,status:{in:["SENDING","UNKNOWN","PENDING"]},OR:[{clientTransactionId:null},{clientTransactionId:checkout.client_transaction_id}]},data:{clientTransactionId:checkout.client_transaction_id,status:"PENDING"}});
  }catch(e){
    // These errors explicitly reject the request; ambiguous network/5xx errors remain locked.
    if(e instanceof SumUpError&&[400,401,403,404,409,422].includes(e.status)){
      await settleFailure(a.id,"REJECTED");
    }else{
      await prisma.posSumUpAttempt.updateMany({where:{id:a.id,status:"SENDING",clientTransactionId:null},data:{status:"UNKNOWN"}});
    }
  }
  return prisma.posSumUpAttempt.findUniqueOrThrow({where:{id:a.id}});
}

async function settleReservations(tx:Prisma.TransactionClient,a:PosSumUpAttempt,paid:boolean,saleId?:string){
  const q=quoteOf(a);
  await settleDiscount(tx,q.discount?.id,paid);
  const reserves=await tx.inventoryReservation.findMany({where:{referenceType:REF,referenceId:a.id,status:"ACTIVE"}});
  const tracked=q.lines.filter(l=>l.trackInventory&&l.variantId&&l.stockId);
  if(reserves.length!==tracked.length||tracked.some(l=>!reserves.some(r=>r.variantId===l.variantId&&r.quantity===l.quantity&&r.locationId===q.locationId)))throw new Error("Voorraadreservering inconsistent. Laat de betaling controleren.");
  for(const r of reserves){
    const stock=await tx.inventoryStock.findUniqueOrThrow({where:{variantId_locationId:{variantId:r.variantId,locationId:r.locationId}}});
    if(stock.reserved<r.quantity|| (paid&&stock.onHand<r.quantity))throw new Error("Voorraadreservering inconsistent.");
    await tx.inventoryStock.update({where:{id:stock.id},data:{reserved:{decrement:r.quantity},...(paid?{onHand:{decrement:r.quantity}}:{})}});
    await tx.inventoryReservation.update({where:{id:r.id},data:{status:paid?"CONSUMED":"RELEASED"}});
    if(paid)await tx.inventoryMovement.create({data:{variantId:r.variantId,locationId:r.locationId,userId:a.userId,type:"POS_SALE",quantity:-r.quantity,stockAfter:stock.onHand-r.quantity,referenceType:"POS_SALE",referenceId:saleId,note:"SumUp Solo verkoop"}});
  }
  if(q.gift){
    const g=await tx.giftCard.findUniqueOrThrow({where:{id:q.gift.id}});
    if(g.reservedCents<q.gift.amount||g.balanceCents<q.gift.amount)throw new Error("Cadeaubonreservering inconsistent.");
    await tx.giftCard.update({where:{id:g.id},data:{reservedCents:{decrement:q.gift.amount},...(paid?{balanceCents:{decrement:q.gift.amount}}:{})}});
    if(paid)await tx.giftCardUse.create({data:{giftCardId:g.id,posSaleId:saleId,amountCents:q.gift.amount,status:"CONSUMED"}});
  }
  if(q.loyalty){
    if(paid)await activity(tx,q.loyalty.cardId,saleId+":earn",q.loyalty.earn,"POS_EARN",saleId,a.userId);
    else await activity(tx,q.loyalty.cardId,a.id+":sumup-release",q.loyalty.spend,"ORDER_RELEASE",a.id,a.userId);
  }
}
async function settleFailure(id:string,status:"FAILED"|"REJECTED"){
  const result=await prisma.$transaction(async tx=>{
    const a=await tx.posSumUpAttempt.findUniqueOrThrow({where:{id}});
    if(terminal.has(a.status))return a;
    // Do not process a rejection if an accepted transaction ID was already recorded.
    if(status==="REJECTED"&&a.clientTransactionId)return a;
    await settleReservations(tx,a,false);
    return tx.posSumUpAttempt.update({where:{id},data:{status,activeReader:null}});
  },serializable);
  const q=quoteOf(result);if(q.loyalty?.cardId)scheduleWalletSync(q.loyalty.cardId);
  return result;
}
async function settleSuccess(id:string,transaction:SumUpTransaction){
  const result=await prisma.$transaction(async tx=>{
    const a=await tx.posSumUpAttempt.findUniqueOrThrow({where:{id}});
    if(a.status==="PAID")return {a,created:false};
    if(terminal.has(a.status))throw new Error("Betaling is al afgesloten. Controleer SumUp.");
    if(!verifySumupTransaction(transaction,{...a,amountCents:Number(a.amountCents)})||transaction.status!=="SUCCESSFUL")throw new Error("SumUp-betaling komt niet overeen.");
    const q=quoteOf(a);
    const existing=await tx.posSale.findUnique({where:{requestKey:a.id}});
    if(existing)throw new Error("Verkoopreferentie is al in gebruik. Controleer de betaling.");
    const ids=q.lines.flatMap(l=>l.variantId?[l.variantId]:[]);
    const stillThere=new Set((await tx.productVariant.findMany({where:{id:{in:ids}},select:{id:true}})).map(v=>v.id));
    const sale=await tx.posSale.create({data:{
      ...(q.businessDetails?{businessDetails:q.businessDetails}:{}),discountCode:q.discount?.code??null,discountTotal:amount(q.discount?.amountCents??0),saleNumber:"POS-SU-"+a.id.toUpperCase(),requestKey:a.id,userId:a.userId,locationId:q.locationId,paymentMethod:"CARD",giftPaidCents:q.giftPaidCents,
      ...(q.loyalty?{loyaltyCardId:q.loyalty.cardId,loyaltyEarnPoints:q.loyalty.earn,loyaltySpendPoints:q.loyalty.spend,loyaltyDiscountCents:q.loyalty.discount}:{}),
      total:amount(q.totalCents),netTotal:amount(q.totalCents-q.taxTotalCents),taxTotal:amount(q.taxTotalCents),note:"SumUp "+transaction.transaction_code,
      items:{create:q.lines.map(l=>({variantId:l.variantId&&stillThere.has(l.variantId)?l.variantId:null,productName:l.productName,variantLabel:l.variantLabel,sku:l.sku,barcode:l.barcode,quantity:l.quantity,unitPrice:amount(l.unitPriceCents),taxPercentage:new Prisma.Decimal(l.taxPercentage.toFixed(2)),netAmount:amount(l.netCents),taxAmount:amount(l.taxCents),lineTotal:amount(l.lineTotalCents)}))}
    }});
    await settleReservations(tx,a,true,sale.id);
    await tx.auditLog.create({data:{userId:a.userId,action:"POS_SALE_CREATED",entityType:"PosSale",entityId:sale.id,metadata:{saleNumber:sale.saleNumber,paymentMethod:"CARD",provider:"SUMUP",transactionCode:transaction.transaction_code}}});
    const updated=await tx.posSumUpAttempt.update({where:{id},data:{status:"PAID",activeReader:null,transactionCode:transaction.transaction_code,saleId:sale.id}});
    return {a:updated,created:true};
  },serializable);
  if(result.created&&result.a.saleId){
    const q=quoteOf(result.a);if(q.loyalty?.cardId)scheduleWalletSync(q.loyalty.cardId);
    await syncPosSaleToBillit(result.a.saleId).catch(()=>console.error("Billit SumUp sync mislukt"));
  }
  return result.a;
}

export async function refreshSumupAttempt(id:string) {
  let a=await prisma.posSumUpAttempt.findUniqueOrThrow({where:{id}});
  if(terminal.has(a.status))return a;
  let t:SumUpTransaction|null=null;
  try{
    if(a.clientTransactionId)t=await findSumupTransaction(a.merchantCode,a.clientTransactionId);
    else if(process.env.SUMUP_AFFILIATE_KEY&&process.env.SUMUP_APP_ID)t=await findSumupByReference(a.merchantCode,a.id);
    if(!t)return a;
    if(!verifySumupTransaction(t,{...a,amountCents:Number(a.amountCents)})){
      await prisma.posSumUpAttempt.updateMany({where:{id,status:{notIn:[...terminal]}},data:{status:"REVIEW"}});
      return prisma.posSumUpAttempt.findUniqueOrThrow({where:{id}});
    }
    if(t.status==="SUCCESSFUL")return await settleSuccess(id,t);
    if(t.status==="FAILED"||t.status==="CANCELLED")return await settleFailure(id,"FAILED");
    if(t.status==="REFUNDED")await prisma.posSumUpAttempt.updateMany({where:{id,status:{notIn:[...terminal]}},data:{status:"REVIEW"}});
  }catch(e){
    // If payment may have succeeded but local finalization cannot be confirmed,
    // leave the reader locked. A later check retries the same attempt, never a charge.
    console.error("SumUp status/finalization not confirmed",a.id,e instanceof SumUpError?e.status:"status unavailable");
  }
  return prisma.posSumUpAttempt.findUniqueOrThrow({where:{id}});
}

export async function receiveSumupWebhook(token:string,event:{client_transaction_id:string;merchant_code:string;status:"successful"|"failed"}) {
  const a=await prisma.posSumUpAttempt.findUnique({where:{callbackToken:token}});
  if(!a||event.merchant_code!==a.merchantCode||terminal.has(a.status))return;
  if(a.clientTransactionId&&a.clientTransactionId!==event.client_transaction_id)throw new Error("SumUp transaction mismatch");
  // A random per-attempt callback token is required. The callback never proves a
  // payment: success/failure always comes from the authenticated Transactions API.
  await prisma.posSumUpAttempt.updateMany({where:{id:a.id,status:{notIn:[...terminal]},OR:[{clientTransactionId:null},{clientTransactionId:event.client_transaction_id}]},data:{clientTransactionId:event.client_transaction_id,status:"PENDING"}});
  const matched=await prisma.posSumUpAttempt.findUniqueOrThrow({where:{id:a.id}});
  if(event.status==="failed"&&matched.clientTransactionId===event.client_transaction_id){
    const t=await findSumupTransaction(a.merchantCode,event.client_transaction_id);
    // A final failed provider callback can precede a transaction record (e.g.
    // device rejects payment before creating one). The per-attempt URL token
    // plus the accepted checkout ID authenticates the failed callback.
    if(!t){await settleFailure(a.id,"FAILED");return;}
  }
  await refreshSumupAttempt(a.id);
}
export function publicSumupAttempt(a:PosSumUpAttempt,own:boolean) {
  return {id:a.id,status:a.status,amountCents:Number(a.amountCents),own,saleNumber:own&&a.status==="PAID"? "POS-SU-"+a.id.toUpperCase():null};
}
