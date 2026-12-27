import test from "node:test";
import assert from "node:assert/strict";
import {validateDiscount,reserveDiscount,settleDiscount} from "../lib/discounts";
import {newsletterPromoActive} from "../lib/newsletter-promotion";
test("promotion includes all of 30 January in Belgium",()=>{
 assert.equal(newsletterPromoActive(new Date("2027-01-30T22:59:59.999Z")),true);
 assert.equal(newsletterPromoActive(new Date("2027-01-30T23:00:00.000Z")),false);
});
test("shared one-use coupon reserves, releases on failure, consumes once on success",async()=>{
 const d={id:"d",code:"NIEUWS-TEST",type:"PERCENT",value:10,active:true,usedCount:0,reservedCount:0,maxUses:1,endsAt:new Date(Date.now()+3600000)};
 const db:any={discountCode:{findUnique:async()=>({...d}),updateMany:async({where,data}:any)=>{
  if(where.usedCount!==undefined&&(where.usedCount!==d.usedCount||where.reservedCount!==d.reservedCount))return{count:0};
  if(where.reservedCount?.gt!==undefined&&d.reservedCount<=where.reservedCount.gt)return{count:0};
  d.reservedCount+=(data.reservedCount.increment??0)-(data.reservedCount.decrement??0);
  d.usedCount+=data.usedCount?.increment??0;return{count:1};
 }}};
 const a=await validateDiscount("nieuws-test",2500,db),b=await validateDiscount("NIEUWS-TEST",2500,db);
 assert.equal(a?.amountCents,250);
 await reserveDiscount(db,a);
 await assert.rejects(reserveDiscount(db,b),/intussen/);
 await assert.rejects(validateDiscount("NIEUWS-TEST",2500,db),/gereserveerd/);
 await settleDiscount(db,d.id,false);
 const c=await validateDiscount("NIEUWS-TEST",2500,db);
 await reserveDiscount(db,c);await settleDiscount(db,d.id,true);
 assert.equal(d.usedCount,1);assert.equal(d.reservedCount,0);
 await assert.rejects(validateDiscount("NIEUWS-TEST",2500,db),/gebruikt/);
});
