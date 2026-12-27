import {test} from "node:test";
import assert from "node:assert/strict";
import {businessCustomerSchema} from "../lib/business-customer";
const b=businessCustomerSchema.parse({companyName:"Test BV",vatNumber:"BE0123456749",street:"Teststraat",houseNumber:"7",box:"",postalCode:"9240",city:"Zele",country:"BE",email:"factuur@example.invalid"});
const quote:any={businessDetails:b,locationId:"store",lines:[{variantId:null,trackInventory:false,stockId:null,quantity:1,productName:"Test",variantLabel:"",sku:"FREE",barcode:null,unitPriceCents:1210,taxPercentage:21,netCents:1000,taxCents:210,lineTotalCents:1210}],totalCents:1210,taxTotalCents:210,loyalty:null,gift:null,giftPaidCents:0,remainingCents:1210};
let attempt:any,saved:any,synced:string|undefined;
let coupon={usedCount:0,reservedCount:0};
const tx:any={
 posSumUpAttempt:{findUnique:async({where}:any)=>where.id===attempt?.id?attempt:null,findUniqueOrThrow:async()=>attempt,create:async({data}:any)=>attempt={...data},update:async({data}:any)=>attempt={...attempt,...data},updateMany:async({data}:any)=>{attempt={...attempt,...data};return{count:1}}},
 posSale:{findUnique:async()=>null,create:async({data}:any)=>{saved=data;return {...data,id:"sale-id"}}},
 discountCode:{updateMany:async({where,data}:any)=>{if(where.usedCount!==undefined&&(where.usedCount!==coupon.usedCount||where.reservedCount!==coupon.reservedCount))return{count:0};if(where.reservedCount?.gt!==undefined&&coupon.reservedCount<=where.reservedCount.gt)return{count:0};coupon.reservedCount+=(data.reservedCount.increment??0)-(data.reservedCount.decrement??0);coupon.usedCount+=data.usedCount?.increment??0;return{count:1}}},
 productVariant:{findMany:async()=>[]},inventoryReservation:{findMany:async()=>[]},auditLog:{create:async()=>({})}
};
const db={...tx,$transaction:async(fn:any)=>fn(tx)};
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/db")return {prisma:db};
 if(name==="@/lib/pos")return {quotePosSale:async()=>quote};
 if(name==="@/lib/loyalty")return {activity:async()=>{}};
 if(name==="@/lib/google-wallet")return {scheduleWalletSync:()=>{}};
 if(name==="@/lib/billit")return {syncPosSaleToBillit:async(id:string)=>{synced=id}};
 if(name==="@/lib/sumup")return {sumupConfig:()=>({merchantCode:"merchant",readerId:"reader",base:"https://example.invalid"}),startSumupReader:async()=>({client_transaction_id:"client"}),findSumupTransaction:async()=>({status:"SUCCESSFUL",transaction_code:"txn"}),verifySumupTransaction:()=>true};
 return load.call(this,name,...args);
};
const {prepareSumupAttempt,refreshSumupAttempt}=require("../lib/sumup-pos") as typeof import("../lib/sumup-pos");Module._load=load;
test("SumUp retains business data in pending quote and only syncs after verified payment",async()=>{
 const id="00000000-0000-4000-8000-000000000001";
 const a=await prepareSumupAttempt({requestKey:id,expectedDueCents:1210,userId:"cashier",paymentMethod:"CARD",items:[{manual:true,priceCents:1210,taxRateId:"vat21",quantity:1}],businessDetails:b});
 assert.equal(a.status,"PENDING");assert.equal((a.quote as any).businessDetails.companyName,"Test BV");assert.equal(synced,undefined);assert.equal(saved,undefined);
 b.companyName="Changed";
 const done=await refreshSumupAttempt(id);
 assert.equal(done.status,"PAID");assert.equal((saved as any).businessDetails.companyName,"Test BV");assert.equal((saved as any).businessDetails.vatNumber,"BE0123456749");assert.equal(synced,"sale-id");
});

test("SumUp reserves coupon before terminal payment and consumes once after verified success",async()=>{
 attempt=undefined;saved=undefined;synced=undefined;
 quote.discount={id:"d",code:"NIEUWS-TEST",amountCents:121,usedCount:0,reservedCount:0};
 quote.totalCents=1089;quote.remainingCents=1089;quote.taxTotalCents=189;
 quote.lines[0]={...quote.lines[0],lineTotalCents:1089,netCents:900,taxCents:189};
 const id="00000000-0000-4000-8000-000000000002";
 const a=await prepareSumupAttempt({requestKey:id,expectedDueCents:1089,userId:"cashier",paymentMethod:"CARD",items:[{manual:true,priceCents:1210,taxRateId:"vat21",quantity:1}],discountCode:"NIEUWS-TEST",expectedDiscountCents:121});
 assert.equal(a.status,"PENDING");assert.equal(coupon.reservedCount,1);assert.equal(coupon.usedCount,0);
 await refreshSumupAttempt(id);await refreshSumupAttempt(id);
 assert.equal(coupon.reservedCount,0);assert.equal(coupon.usedCount,1);assert.equal(saved.discountCode,"NIEUWS-TEST");assert.equal(String(saved.discountTotal),"1.21");
});
