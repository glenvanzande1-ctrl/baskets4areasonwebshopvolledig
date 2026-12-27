import test from "node:test";
import assert from "node:assert/strict";
import {discountQrPayload,scannedDiscountCode} from "../lib/discount-qr-format";
const coupon="NIEUWS-0123456789ABCDEF01234567";
let session:any={role:"CASHIER",userId:"cashier"};
let record:any={id:"discount",code:coupon,active:true,type:"PERCENT",value:10,maxUses:1,usedCount:0,reservedCount:0,endsAt:new Date(Date.now()+3600000)};
let lookedUp=0;
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/auth")return {getSession:async()=>session};
 if(name==="@/lib/db")return {prisma:{discountCode:{findUnique:async({where}:any)=>{lookedUp++;return where.code===coupon?record:null;}}}};
 return load.call(this,name,...args);
};
const {POST}=require("../app/api/pos/discount/route") as typeof import("../app/api/pos/discount/route");Module._load=load;
function req(raw:string){
 return new Request("https://example.test/api/pos/discount",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:scannedDiscountCode(raw),subtotalCents:5000})});
}
test("scanned coupon applies 10% and preview does not consume it",async()=>{
 const raw=discountQrPayload(coupon);
 session=null;assert.equal((await POST(req(raw))).status,403);assert.equal(lookedUp,0);
 session={role:"CASHIER"};const result=await POST(req(raw));assert.equal(result.status,200);assert.deepEqual(await result.json(),{code:coupon,amountCents:500});
 assert.equal(record.usedCount,0);assert.equal(record.reservedCount,0);
});
test("used, reserved, expired and invalid QR codes cannot be applied",async()=>{
 const raw=discountQrPayload(coupon);
 record.usedCount=1;assert.equal((await POST(req(raw))).status,400);
 record.usedCount=0;record.reservedCount=1;assert.equal((await POST(req(raw))).status,400);
 record.reservedCount=0;record.endsAt=new Date(Date.now()-1000);assert.equal((await POST(req(raw))).status,400);
 assert.equal((await POST(req("B4L-00112233AABBCCDD"))).status,400);
});
