import test from "node:test";
import assert from "node:assert/strict";
import {earnedPoints,rewardQuote,splitDiscount,cumulativeReturnPoints,code128,DEFAULT_LOYALTY} from "../lib/loyalty-rules";
import {activity,prepareLoyalty,settleOrderLoyalty,returnLoyalty} from "../lib/loyalty";
import type {Prisma} from "@prisma/client";
test("points on final paid merchandise, no fractions",()=>{assert.equal(earnedPoints(2499,1),24);assert.equal(earnedPoints(2499,2),49);assert.equal(earnedPoints(-100,1),0)});
test("redemption refuses stale/insufficient balance and too-small purchase",()=>{
 assert.throws(()=>rewardQuote(99,1000,DEFAULT_LOYALTY,true));assert.throws(()=>rewardQuote(100,499,DEFAULT_LOYALTY,true));
 assert.deepEqual(rewardQuote(100,1000,DEFAULT_LOYALTY,true),{points:100,cents:500});
});
test("proportional discount is cent-exact and non-negative",()=>{
 for(let total=1;total<25;total++){const parts=Array(total).fill(1);for(let d=0;d<=total;d++){const v=splitDiscount(parts,d);assert.equal(v.reduce((a,b)=>a+b,0),total-d);assert.ok(v.every(n=>n>=0))}}
 assert.deepEqual(splitDiscount([1000,2000],500),[833,1667]);
});
test("cumulative refunds finish exactly at original points",()=>{
 assert.equal(cumulativeReturnPoints(7,100,300),2);assert.equal(cumulativeReturnPoints(7,200,300),4);assert.equal(cumulativeReturnPoints(7,300,300),7);
});
test("Code128 B uses valid start, checksum, stop and quiet zones",()=>{
 const r=code128("AB");assert.deepEqual(r.symbols,[104,33,34,102,106]);assert.equal(r.bars[0].x,10);assert.ok(r.width-r.bars.at(-1)!.x>=10);
 assert.throws(()=>code128("é"));
});
function mock(points=150){
 const c={id:"card",points,active:true,verifiedAt:new Date(),walletSyncPending:false};
 const log=new Map<string,any>();
 const tx={
  loyaltyCard:{findUnique:async()=>({...c}),updateMany:async({where,data}:any)=>{if(!c.active||c.points<where.points.gte)return{count:0};c.points+=data.points.increment;c.walletSyncPending=true;return{count:1}},update:async({data}:any)=>{c.points+=data.points.increment;c.walletSyncPending=true;return{...c}}},
  loyaltySettings:{findUnique:async()=>DEFAULT_LOYALTY},
  loyaltyActivity:{findUnique:async({where}:any)=>log.get(where.key),create:async({data}:any)=>{assert.ok(!log.has(data.key));log.set(data.key,data);return data}}
 } as unknown as Prisma.TransactionClient;
 return {tx,c,log};
}
test("reserve points once, award only once on paid webhook",async()=>{
 const {tx,c,log}=mock();const p=await prepareLoyalty(tx,c.id,3000,true,500);assert.deepEqual(p,{cardId:"card",spend:100,discount:500,earn:25,rate:1});
 await activity(tx,c.id,"order:spend",-100,"REWARD","order");await activity(tx,c.id,"order:spend",-100,"REWARD","order");assert.equal(c.points,50);
 const o={id:"order",loyaltyCardId:c.id,loyaltyEarnPoints:25,loyaltySpendPoints:100};
 await settleOrderLoyalty(tx,o,true);await settleOrderLoyalty(tx,o,true);
 assert.equal(c.points,75);assert.equal(log.size,2);
});
test("failed payment releases reserved reward once and does not earn",async()=>{
 const {tx,c}=mock();await activity(tx,c.id,"order:spend",-100,"REWARD");const o={id:"order",loyaltyCardId:c.id,loyaltyEarnPoints:25,loyaltySpendPoints:100};
 await settleOrderLoyalty(tx,o,false);await settleOrderLoyalty(tx,o,false);assert.equal(c.points,150);
});
test("insufficient points are never debited",async()=>{const {tx,c}=mock(20);await assert.rejects(activity(tx,c.id,"sale:spend",-100,"REWARD"),/puntensaldo/);assert.equal(c.points,20)});
test("partial and full POS returns restore rewards and reverse earned points",async()=>{
 const {tx,c}=mock(75);
 const sale={id:"sale",loyaltyCardId:c.id,loyaltyEarnPoints:25,loyaltySpendPoints:100,total:25,loyaltyDiscountCents:500};
 await returnLoyalty(tx,sale,"r1",0,1000,0,833);assert.equal(c.points,100);
 await returnLoyalty(tx,sale,"r2",1000,3000,833,2500);assert.equal(c.points,150);
 await returnLoyalty(tx,sale,"r2",1000,3000,833,2500);assert.equal(c.points,150);
});
