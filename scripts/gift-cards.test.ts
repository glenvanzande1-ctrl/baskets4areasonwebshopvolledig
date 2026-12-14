import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {parseGiftAmount,giftExpiry,giftAvailable,giftTender} from "../lib/gift-card-rules";
import {claimGift,recordGiftUse,settleGiftOrder,refundPosGift} from "../lib/gift-cards";

test("gift amount is positive and cent-exact within limits",()=>{
 for(const [amount,cents] of [["1",100],["7,85",785],["1000,00",100000],["12.30",1230]] as const)assert.equal(parseGiftAmount(amount),cents);
 for(const invalid of ["","0","0,99","1000,01","-5","1,234","1e3","Infinity"])assert.equal(parseGiftAmount(invalid),null);
});
test("calendar year expiry including leap-day",()=>{
 assert.equal(giftExpiry(new Date("2024-02-29T10:00:00Z")).toISOString(),"2025-02-28T10:00:00.000Z");
 assert.equal(giftExpiry(new Date("2026-12-14T10:00:00Z")).toISOString(),"2027-12-14T10:00:00.000Z");
});
test("availability rejects blocked, expired and pending cards",()=>{
 const now=new Date("2026-12-14T10:00:00Z");
 const base={status:"ACTIVE",expiresAt:new Date("2027-12-14T10:00:00Z"),balanceCents:5000,reservedCents:2000};
 assert.equal(giftAvailable(base,now),3000);
 assert.equal(giftAvailable({...base,status:"BLOCKED"},now),0);
 assert.equal(giftAvailable({...base,status:"PENDING"},now),0);
 assert.equal(giftAvailable({...base,expiresAt:now},now),0);
 assert.equal(giftTender(3000,4400),3000);
 assert.equal(giftTender(3000,700),700);
});
const code="B4A-GC-ABCD-EF01-2345-6789-ABCD-EF01";
function fake(){
 const card:any={id:"card",status:"ACTIVE",expiresAt:new Date(Date.now()+86400000),balanceCents:5000,reservedCents:0,codeHash:createHash("sha256").update(code.replace(/-/g,"")).digest("hex")};
 const uses:any[]=[];
 const patch=(obj:any,data:any)=>{for(const [k,v] of Object.entries(data) as any){if(v&&typeof v==="object"&&"increment" in v)obj[k]+=v.increment;else if(v&&typeof v==="object"&&"decrement" in v)obj[k]-=v.decrement;else obj[k]=v;}return {...obj};};
 const tx:any={
  giftCard:{
   findUnique:async({where}:any)=>where.codeHash===card.codeHash?{...card}:null,
   findUniqueOrThrow:async()=>({...card}),
   updateMany:async({where,data}:any)=>{if(where.balanceCents!==card.balanceCents||where.reservedCents!==card.reservedCents||card.status!=="ACTIVE")return {count:0};patch(card,data);return {count:1};},
   update:async({data}:any)=>patch(card,data)
  },
  giftCardUse:{
   create:async({data}:any)=>{const u={id:"use-"+uses.length,refundedCents:0,...data};uses.push(u);return u;},
   findUnique:async({where,include}:any)=>{const u=uses.find(x=>where.orderId?x.orderId===where.orderId:x.posSaleId===where.posSaleId);return u?{...u,...(include?{giftCard:{...card}}:{})}:null;},
   update:async({where,data}:any)=>patch(uses.find(u=>u.id===where.id),data)
  }
 };
 return {tx,card,uses};
}
test("a reservation blocks use across channels until payment, then consumes once",async()=>{
 const {tx,card,uses}=fake();
 const claim=await claimGift(tx,code,3000,3000);
 await recordGiftUse(tx,claim,{orderId:"web"});
 assert.equal(card.balanceCents,5000);assert.equal(card.reservedCents,3000);
 await assert.rejects(claimGift(tx,code,3000,3000),/gewijzigd/);
 const second=await claimGift(tx,code,3000,2000);
 await recordGiftUse(tx,second,{posSaleId:"pos"});
 assert.equal(card.balanceCents,3000);assert.equal(card.reservedCents,3000);
 await settleGiftOrder(tx,"web",true);
 await settleGiftOrder(tx,"web",true);
 assert.equal(card.balanceCents,0);assert.equal(card.reservedCents,0);
 assert.equal(uses[0].status,"CONSUMED");
});
test("failed payment releases the reserved amount exactly once",async()=>{
 const {tx,card,uses}=fake();
 await recordGiftUse(tx,await claimGift(tx,code,3000,3000),{orderId:"web"});
 await settleGiftOrder(tx,"web",false);await settleGiftOrder(tx,"web",false);
 assert.equal(card.balanceCents,5000);assert.equal(card.reservedCents,0);
 assert.equal(uses[0].status,"RELEASED");
});
test("POS return restores only the originally spent voucher amount",async()=>{
 const {tx,card,uses}=fake();
 await recordGiftUse(tx,await claimGift(tx,code,3000,3000),{posSaleId:"pos"});
 assert.equal(await refundPosGift(tx,"pos",2000),2000);
 assert.equal(await refundPosGift(tx,"pos",2000),1000);
 assert.equal(await refundPosGift(tx,"pos",1000),0);
 assert.equal(card.balanceCents,5000);
 assert.equal(uses[0].refundedCents,3000);
});
test("invalid code and stale quoted amount cannot debit",async()=>{
 const {tx,card}=fake();
 await assert.rejects(claimGift(tx,"B4A-GC-INVALID",1000,1000),/ongeldig/);
 await assert.rejects(claimGift(tx,code,1000,999),/gewijzigd/);
 assert.equal(card.balanceCents,5000);
});
test("expired voucher refunds require a manager instead of silently consuming or crediting",async()=>{
 const {tx,card}=fake();
 await recordGiftUse(tx,await claimGift(tx,code,1000,1000),{posSaleId:"pos"});
 card.expiresAt=new Date(Date.now()-1000);
 await assert.rejects(refundPosGift(tx,"pos",500),/beheerder/);
 assert.equal(card.balanceCents,4000);
});
