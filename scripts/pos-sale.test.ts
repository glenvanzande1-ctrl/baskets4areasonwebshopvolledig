import { test } from "node:test";
import assert from "node:assert/strict";

// No live services are used by these tests.
process.env.DATABASE_URL = "postgresql://test:test@127.0.0.1:1/test";
process.env.DIRECT_URL = process.env.DATABASE_URL;
const { prisma } = require("../lib/db") as typeof import("../lib/db");
const Module = require("node:module");
const originalLoad = Module._load;
Module._load = function (request: string, ...args: any[]) {
  if (request === "@/lib/billit") return { syncPosSaleToBillit: async () => ({ status: "SENT" }) };
  return originalLoad.call(this, request, ...args);
};
const { createPosSale } = require("../lib/pos") as typeof import("../lib/pos");
Module._load = originalLoad;

let saved: any;
let inventoryUpdates: any[];
let movements: any[];
let voucher: any={id:"voucher",status:"ACTIVE",expiresAt:new Date(Date.now()+86400000),balanceCents:5000,reservedCents:0};
let giftUse:any;
let discount={id:"coupon",code:"NIEUWS-TEST",active:true,type:"PERCENT",value:10,maxUses:1,usedCount:0,reservedCount:0};
let card={id:"card",cardCode:"B4L-0123456789ABCDEF",active:true,verifiedAt:new Date(),points:150};
let pointLog=new Map<string,any>();

const tx = {
  inventoryLocation: { findFirst: async () => ({ id: "store" }) },
  productVariant: { findUnique: async ({ where }: any) => where.id === "known" ? {
    id: "known", sku: "SKU", barcode:"123456789", price: "12.50", trackInventory: true,
    active: true, product: { active: true, name: "Testproduct" }, taxRate: { percentage: 21 },
    option1Value: null, option2Value: null,
  } : null },
  inventoryStock: { upsert: async () => ({ id: "stock", onHand: 5, reserved: 0 }), update: async (v: any) => {inventoryUpdates.push(v);} },
  taxRate: { findMany: async ({where}: any) => [{id:"vat6",percentage:6},{id:"vat21",percentage:21}].filter(r=>where.id.in.includes(r.id)) },
  posSale: { create: async ({data}: any) => { saved = data; return { id:"sale", saleNumber:data.saleNumber }; } },
  inventoryMovement: { create: async (v: any) => { movements.push(v); } },
  auditLog: { create: async () => ({}) },
  loyaltyCard:{findUnique:async()=>({...card}),updateMany:async({where,data}:any)=>{if(card.points<where.points.gte)return{count:0};card.points+=data.points.increment;return{count:1}},update:async({data}:any)=>{card.points+=data.points.increment;return{...card}}},
  loyaltySettings:{findUnique:async()=>({enabled:true,pointsPerEuro:1,rewardPoints:100,rewardCents:500})},
  loyaltyActivity:{findUnique:async({where}:any)=>pointLog.get(where.key),create:async({data}:any)=>{pointLog.set(data.key,data);return data}},
  giftCard:{
   findUnique:async()=>({...voucher}),
   findUniqueOrThrow:async()=>({...voucher}),
   updateMany:async({where,data}:any)=>{if(where.balanceCents!==voucher.balanceCents||where.reservedCents!==voucher.reservedCents)return{count:0};voucher.balanceCents-=data.balanceCents.decrement;return{count:1};}
  },
  discountCode:{findUnique:async()=>({...discount}),updateMany:async({where,data}:any)=>{if(where.usedCount!==undefined&&(where.usedCount!==discount.usedCount||where.reservedCount!==discount.reservedCount))return{count:0};if(where.reservedCount?.gt!==undefined&&discount.reservedCount<=where.reservedCount.gt)return{count:0};discount.reservedCount+=(data.reservedCount.increment??0)-(data.reservedCount.decrement??0);discount.usedCount+=data.usedCount?.increment??0;return{count:1}}},
  giftCardUse:{create:async({data}:any)=>{giftUse=data;return data;}}

};
(prisma as any).$transaction = async (fn: any) => {
  saved = undefined; inventoryUpdates = []; movements = []; giftUse=undefined;
  return fn(tx);
};


const manual = { manual: true as const, priceCents:785, taxRateId:"vat6", description:"Los artikel", quantity:1 };
test("manual-only sale writes a snapshot with no catalog or stock changes", async () => {
  await createPosSale({userId:"cashier",items:[manual],paymentMethod:"CARD"});
  assert.equal(String(saved.total),"7.85");
  assert.equal(String(saved.taxTotal),"0.44");
  assert.equal(saved.items.create[0].variantId,null);
  assert.equal(saved.items.create[0].productName,"Los artikel");
  assert.equal(inventoryUpdates.length,0);
  assert.equal(movements.length,0);
});
test("mixed sale calculates cash/change and updates only catalog stock", async () => {
  await createPosSale({userId:"cashier",items:[{variantId:"known",quantity:2},manual],paymentMethod:"CASH",cashReceived:40});
  assert.equal(String(saved.total),"32.85");
  assert.equal(String(saved.taxTotal),"4.78");
  assert.equal(String(saved.changeDue),"7.15");
  assert.equal(saved.items.create.length,2);
  assert.equal(inventoryUpdates.length,1);
  assert.equal(inventoryUpdates[0].data.onHand,3);
  assert.equal(movements.length,1);
});
test("invalid free prices, unknown VAT and insufficient cash are rejected", async () => {
  await assert.rejects(createPosSale({userId:"cashier",items:[{...manual,priceCents:0}],paymentMethod:"CARD"}),/Ongeldig vrij artikel/);
  await assert.rejects(createPosSale({userId:"cashier",items:[{...manual,taxRateId:"invalid"}],paymentMethod:"CARD"}),/BTW-tarief/);
  assert.equal(saved,undefined);
  await assert.rejects(createPosSale({userId:"cashier",items:[manual],paymentMethod:"CASH",cashReceived:1}),/cashbedrag/);
  assert.equal(saved,undefined);
});

test("voucher-only POS payment records the full VAT and deducts no external money",async()=>{
 voucher.balanceCents=5000;
 await createPosSale({userId:"cashier",items:[manual],paymentMethod:"GIFT_CARD",giftCode:"B4A-GC-TEST",expectedGiftCents:785});
 assert.equal(saved.paymentMethod,"GIFT_CARD");
 assert.equal(saved.giftPaidCents,785);
 assert.equal(String(saved.total),"7.85");
 assert.equal(String(saved.taxTotal),"0.44");
 assert.equal(voucher.balanceCents,4215);
 assert.equal(giftUse.status,"CONSUMED");
 assert.equal(saved.cashReceived,null);
});
test("partial gift plus cash calculates change from the remaining amount",async()=>{
 voucher.balanceCents=500;
 await createPosSale({userId:"cashier",items:[manual],paymentMethod:"CASH",cashReceived:5,giftCode:"B4A-GC-TEST",expectedGiftCents:500});
 assert.equal(saved.paymentMethod,"CASH");
 assert.equal(saved.giftPaidCents,500);
 assert.equal(String(saved.changeDue),"2.15");
 assert.equal(voucher.balanceCents,0);
});

test("POS reward reduces actual price and VAT, then awards points atomically",async()=>{
 card.points=150;pointLog.clear();
 await createPosSale({userId:"cashier",items:[{variantId:"known",quantity:2}],paymentMethod:"CARD",loyaltyCode:card.cardCode,redeemLoyalty:true,expectedLoyaltyCents:500});
 assert.equal(saved.loyaltyDiscountCents,500);assert.equal(saved.loyaltySpendPoints,100);assert.equal(saved.loyaltyEarnPoints,20);
 assert.equal(String(saved.total),"20");assert.equal(String(saved.taxTotal),"3.47");assert.equal(card.points,70);assert.equal(pointLog.size,2);
});

test("business POS sale stores immutable billing snapshot; private sale has no corporate data",async()=>{
 const b={companyName:"Test BV",vatNumber:"BE 0123.456.749",street:"Teststraat",houseNumber:"7",box:"",postalCode:"9240",city:"Zele",country:"BE",email:"factuur@example.invalid"};
 await createPosSale({userId:"cashier",items:[manual],paymentMethod:"CARD",businessDetails:b});
 assert.equal(saved.businessDetails.vatNumber,"BE0123456749");
 assert.equal(saved.businessDetails.companyName,"Test BV");
 b.companyName="Changed";
 assert.equal(saved.businessDetails.companyName,"Test BV");
 await createPosSale({userId:"cashier",items:[manual],paymentMethod:"CARD"});
 assert.equal(saved.businessDetails,undefined);
 await assert.rejects(createPosSale({userId:"cashier",items:[manual],paymentMethod:"CARD",businessDetails:{...b,vatNumber:"BE123"}}));
 assert.equal(saved,undefined);
});

test("newsletter coupon applies to actual cash sale and is consumed",async()=>{
 discount.usedCount=0;discount.reservedCount=0;
 await createPosSale({userId:"cashier",items:[{variantId:"known",quantity:2}],paymentMethod:"CASH",cashReceived:25,discountCode:"NIEUWS-TEST",expectedDiscountCents:250});
 assert.equal(String(saved.total),"22.5");assert.equal(String(saved.discountTotal),"2.5");assert.equal(String(saved.changeDue),"2.5");assert.equal(saved.discountCode,"NIEUWS-TEST");assert.equal(discount.usedCount,1);assert.equal(discount.reservedCount,0);
 await assert.rejects(createPosSale({userId:"cashier",items:[{variantId:"known",quantity:2}],paymentMethod:"CASH",cashReceived:25,discountCode:"NIEUWS-TEST",expectedDiscountCents:250}),/gebruikt/);
});
