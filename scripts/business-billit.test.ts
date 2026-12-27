import {test} from "node:test";
import assert from "node:assert/strict";
process.env.DATABASE_URL="postgresql://test:test@127.0.0.1:1/test";
process.env.DIRECT_URL=process.env.DATABASE_URL;
process.env.BILLIT_ENV="sandbox";process.env.BILLIT_API_KEY="fixture";process.env.BILLIT_PARTY_ID="fixture";process.env.APP_MODE="live";
delete process.env.TEST_EMAIL_TO;delete process.env.TEST_SUPABASE_PROJECT_REF;
const Module=require("node:module"),load=Module._load;
let order:any,sale:any,body:any,requests=0;
const syncs=new Map<string,any>();
const db={
 billitInvoiceSync:{
  findUnique:async({where}:any)=>syncs.get(where.sourceType_sourceId.sourceId)||null,
  upsert:async({where,create}:any)=>{syncs.set(where.sourceType_sourceId.sourceId,create);return create;},
  update:async({where,data}:any)=>{const key=where.sourceType_sourceId.sourceId;syncs.set(key,{...syncs.get(key),...data});}
 },
 order:{findUnique:async()=>order},posSale:{findUnique:async()=>sale}
};
Module._load=function(name:string,...args:any[]){if(name==="server-only")return {};if(name==="@/lib/db")return {prisma:db};return load.call(this,name,...args)};
const {syncOrderToBillit,syncPosSaleToBillit}=require("../lib/billit") as typeof import("../lib/billit");
Module._load=load;
globalThis.fetch=async (url,options)=>{
 assert.equal(url,"https://api.sandbox.billit.be/v1/orders");assert.equal(options?.method,"POST");
 body=JSON.parse(String(options?.body));requests++;return new Response("123",{status:200});
};
const billing={companyName:"Test BV",vatNumber:"BE0123456749",street:"Factuurstraat",houseNumber:"7",box:"",postalCode:"9240",city:"Zele",country:"BE",email:"factuur@example.invalid"};
const items=[{quantity:1,netAmount:10,taxPercentage:21,productName:"Test artikel",sku:"SKU"}];
const paidAt=new Date("2026-12-27T12:00:00Z");
test("paid webshop invoice sends business address and separate shipping address to Billit",async()=>{
 order={id:"order",orderNumber:"WEB1",paidAt,status:"PAID",currency:"EUR",customerId:"c",customerEmail:"private@example.invalid",customerFirstName:"Test",customerLastName:"Klant",customer:{addresses:[]},shippingStreet:"Leverstraat",shippingHouseNumber:"10",shippingPostalCode:"9000",shippingCity:"Gent",shippingCountry:"BE",fulfillmentMethod:"DELIVERY",shippingTotal:0,total:12.1,items,businessDetails:billing};
 await syncOrderToBillit(order.id);
 assert.equal(body.Customer.VATNumber,billing.vatNumber);assert.equal(body.Customer.Name,billing.companyName);assert.equal(body.Customer.Email,billing.email);assert.equal(body.Customer.Addresses[0].Street,"Factuurstraat");assert.equal(body.Customer.Addresses[1].Street,"Leverstraat");assert.equal(body.Paid,true);
 const previous=requests;await syncOrderToBillit(order.id);assert.equal(requests,previous);
});
test("paid POS invoice uses company rather than generic customer; private sale still generic",async()=>{
 sale={id:"pos",saleNumber:"POS1",createdAt:paidAt,status:"COMPLETED",currency:"EUR",paymentMethod:"CASH",total:12.1,items,businessDetails:billing};
 await syncPosSaleToBillit(sale.id);assert.equal(body.Customer.VATNumber,billing.vatNumber);assert.equal(body.Customer.Nr,"B2B-"+billing.vatNumber);assert.equal(body.Paid,true);
 sale={...sale,id:"private",businessDetails:null};await syncPosSaleToBillit(sale.id);assert.equal(body.Customer.Nr,"POS-PARTICULIER");assert.equal(body.Customer.VATNumber,undefined);
});
test("unpaid orders and test mode never call Billit",async()=>{
 const count=requests;order={...order,id:"unpaid",paidAt:null,status:"PENDING_PAYMENT"};await assert.rejects(syncOrderToBillit(order.id));assert.equal(requests,count);
 process.env.APP_MODE="test";await syncPosSaleToBillit("another");assert.equal(requests,count);process.env.APP_MODE="live";
});
