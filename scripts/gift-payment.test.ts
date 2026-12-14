import {test} from "node:test";
import assert from "node:assert/strict";
process.env.DATABASE_URL="postgresql://test:test@127.0.0.1:1/test";
process.env.DIRECT_URL=process.env.DATABASE_URL;
process.env.GIFT_CARD_SECRET="test-only-secret-012345678901234567890";
const {prisma}=require("../lib/db") as typeof import("../lib/db");
const {makeGiftCard,decryptGiftCode}=require("../lib/gift-cards") as typeof import("../lib/gift-cards");
let emailCount=0;
const Module=require("node:module"), originalLoad=Module._load;
Module._load=function(request:string,...args:any[]){if(request==="@/lib/email")return {sendGiftCardEmail:async()=>{emailCount++;return false;}};return originalLoad.call(this,request,...args);};
const {applyGiftPayment}=require("../lib/gift-payment") as typeof import("../lib/gift-payment");
Module._load=originalLoad;
let current:any=null;
const tx={
 giftCard:{
  create:async({data}:any)=>{current={id:"card",providerPaymentId:null,emailSentAt:null,checkoutUrl:null,...data,customerId:data.customerId??null,staffId:data.staffId??null,paymentMethod:data.paymentMethod??null};return {...current};},
  findUniqueOrThrow:async()=>({...current}),
  update:async({data}:any)=>{Object.assign(current,data);return {...current};},
 },
 auditLog:{create:async()=>({})}
};
(prisma as any).$transaction=async(fn:any)=>fn(tx);
(prisma.giftCard as any).findUnique=async({where}:any)=>current?.requestKey===where.requestKey?{...current}:null;
const online={requestKey:"online-key",source:"ONLINE" as const,customerId:"customer",recipientEmail:"test@example.invalid",amountCents:5000};
const payment={id:"test-payment",metadata:{giftCardId:"card"},status:"open" as const,amount:{currency:"EUR",value:"50.00"}};
test("purchase is pending until verified payment; repeat payment never tops up balance",async()=>{
 current=null;emailCount=0;
 const card=await makeGiftCard(online);
 assert.equal(card.status,"PENDING");assert.equal(card.balanceCents,0);assert.equal(emailCount,0);
 assert.match(decryptGiftCode(card.codeEncrypted),/^B4A-GC-/);
 assert.ok(!card.codeEncrypted.includes("B4A-GC-"));assert.equal(card.codeHash.length,64);
 await applyGiftPayment(payment);
 assert.equal(current.status,"PENDING");assert.equal(current.balanceCents,0);assert.equal(emailCount,0);
 await assert.rejects(applyGiftPayment({...payment,status:"paid",amount:{currency:"EUR",value:"1.00"}}),/komt niet overeen/);
 assert.equal(current.balanceCents,0);
 await applyGiftPayment({...payment,status:"paid",paidAt:"2026-01-01T10:00:00.000Z"});
 assert.equal(current.status,"ACTIVE");assert.equal(current.balanceCents,5000);assert.equal(emailCount,1);
 assert.equal(current.expiresAt.toISOString(),"2027-01-01T10:00:00.000Z");
 current.balanceCents=1200;
 await applyGiftPayment({...payment,status:"paid"});
 assert.equal(current.balanceCents,1200);
 await assert.rejects(applyGiftPayment({...payment,id:"other",status:"paid"}),/komt niet overeen/);
});
test("failed purchase stays non-spendable; POS confirmed issue is idempotent",async()=>{
 current=null;emailCount=0;
 await makeGiftCard(online);await applyGiftPayment({...payment,status:"failed"});
 assert.equal(current.status,"FAILED");assert.equal(current.balanceCents,0);assert.equal(emailCount,0);
 current=null;
 const input={requestKey:"pos-key",source:"POS" as const,staffId:"cashier",recipientEmail:"test@example.invalid",amountCents:2500,paymentMethod:"CARD" as const};
 const first=await makeGiftCard(input),retry=await makeGiftCard(input);
 assert.equal(first.status,"ACTIVE");assert.equal(first.balanceCents,2500);
 assert.equal(retry.codeHash,first.codeHash);
 await assert.rejects(makeGiftCard({...input,amountCents:3000}),/aanvraag/);
});
