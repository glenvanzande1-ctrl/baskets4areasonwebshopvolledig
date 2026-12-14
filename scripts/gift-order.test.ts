import {test} from "node:test";
import assert from "node:assert/strict";
process.env.DATABASE_URL="postgresql://test:test@127.0.0.1:1/test";
process.env.DIRECT_URL=process.env.DATABASE_URL;
const {prisma}=require("../lib/db") as typeof import("../lib/db");
const Module=require("node:module"), originalLoad=Module._load;
Module._load=function(request:string,...args:any[]){
 if(request==="@/lib/billit")return{syncOrderToBillit:async()=>{}};
 if(request==="@/lib/email")return{sendOrderPaidEmail:async()=>{},sendGiftCardEmail:async()=>false};
 return originalLoad.call(this,request,...args);
};
const {createPendingOrder,applyMollieStatus}=require("../lib/orders") as typeof import("../lib/orders");
Module._load=originalLoad;
let voucher:any,order:any,use:any,payment:any,cartDeleted:boolean;
const patch=(obj:any,data:any)=>{for(const [k,v] of Object.entries(data) as any){if(v&&typeof v==="object"&&"increment" in v)obj[k]+=v.increment;else if(v&&typeof v==="object"&&"decrement" in v)obj[k]-=v.decrement;else obj[k]=v;}return{...obj};};
function reset(balance:number){voucher={id:"gift",balanceCents:balance,reservedCents:0,status:"ACTIVE",expiresAt:new Date(Date.now()+86400000)};order=null;use=null;payment=null;cartDeleted=false;}
const tx:any={
 customer:{findUniqueOrThrow:async()=>({email:"test@example.invalid",firstName:"Test",lastName:"User"})},
 cart:{findUniqueOrThrow:async()=>({items:[{variantId:"v",quantity:1,variant:{id:"v",sku:"SKU",barcode:null,price:"30.00",active:true,trackInventory:false,product:{name:"Test product",active:true},taxRate:{percentage:21}}}]})},
 inventoryLocation:{findFirst:async()=>({id:"store"})},
 inventoryReservation:{findMany:async()=>[]},
 order:{
  create:async({data}:any)=>{order={id:"order",paidAt:null,...data};return{...order};},
  update:async({data}:any)=>patch(order,data),
  findUnique:async({include}:any)=>({...order,...(include?{payments:payment?[payment]:[]}: {})})
 },
 cartItem:{deleteMany:async()=>{cartDeleted=true;}},
 giftCard:{
  findUnique:async()=>({...voucher}),findUniqueOrThrow:async()=>({...voucher}),
  updateMany:async({where,data}:any)=>{if(where.balanceCents!==voucher.balanceCents||where.reservedCents!==voucher.reservedCents)return{count:0};patch(voucher,data);return{count:1};},
  update:async({data}:any)=>patch(voucher,data)
 },
 giftCardUse:{create:async({data}:any)=>{use={id:"use",...data};return use;},findUnique:async()=>use&&({...use}),update:async({data}:any)=>patch(use,data)},
 payment:{
  findUnique:async()=>payment?{...payment,order:{...order}}:null,
  create:async({data}:any)=>{payment={id:"payment",...data};return{...payment,order:{...order}};},
  update:async({data}:any)=>patch(payment,data)
 }
};
(prisma as any).$transaction=async(fn:any)=>fn(tx);
(prisma.storeSettings as any).upsert=async()=>({pickupEnabled:true,deliveryEnabled:false,minimumOrderAmount:null});
const code="B4A-GC-TEST";
test("webshop: full voucher payment completes order without Mollie, retaining full VAT",async()=>{
 reset(5000);
 const result=await createPendingOrder("customer","cart",{fulfillmentMethod:"PICKUP",giftCode:code,expectedGiftCents:3000});
 assert.equal(result.status,"PAID");assert.equal(result.giftPaidCents,3000);
 assert.equal(String(result.total),"30");assert.equal(String(result.taxTotal),"5.21");
 assert.equal(voucher.balanceCents,2000);assert.equal(voucher.reservedCents,0);assert.equal(use.status,"CONSUMED");assert.ok(cartDeleted);
});
test("webshop: partial voucher is reserved until verified payment; repeat callback is safe",async()=>{
 reset(1000);
 const result=await createPendingOrder("customer","cart",{fulfillmentMethod:"PICKUP",giftCode:code,expectedGiftCents:1000});
 assert.equal(result.status,"PENDING_PAYMENT");assert.equal(voucher.reservedCents,1000);assert.equal(voucher.balanceCents,1000);
 const remote={id:"mp",status:"paid" as const,metadata:{orderId:"order"},amount:{currency:"EUR",value:"20.00"}};
 await assert.rejects(applyMollieStatus({...remote,amount:{currency:"EUR",value:"30.00"}}),/Onbekende/);
 await applyMollieStatus(remote);await applyMollieStatus(remote);
 assert.equal(order.status,"PAID");assert.equal(voucher.balanceCents,0);assert.equal(voucher.reservedCents,0);assert.equal(use.status,"CONSUMED");
 assert.equal(String(payment.amount),"20");assert.ok(cartDeleted);
});
test("webshop: confirmed canceled payment releases gift and does not complete order",async()=>{
 reset(1000);
 await createPendingOrder("customer","cart",{fulfillmentMethod:"PICKUP",giftCode:code,expectedGiftCents:1000});
 const remote={id:"mp",status:"canceled" as const,metadata:{orderId:"order"},amount:{currency:"EUR",value:"20.00"}};
 await applyMollieStatus(remote);
 assert.equal(order.status,"PAYMENT_FAILED");assert.equal(voucher.reservedCents,0);assert.equal(voucher.balanceCents,1000);assert.equal(use.status,"RELEASED");assert.equal(cartDeleted,false);
});
