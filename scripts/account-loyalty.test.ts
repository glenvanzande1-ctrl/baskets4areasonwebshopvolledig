import test from "node:test";
import assert from "node:assert/strict";
import {accountLoyalty} from "../lib/account-loyalty";
import type {Prisma} from "@prisma/client";
const card={customerId:"customer-a",active:true,verifiedAt:new Date(),cardCode:"B4L-00112233AABBCCDD",points:125,webToken:"a".repeat(64)};
function db(result:unknown){
 const seen:unknown[]=[];
 const source={loyaltyCard:{findUnique:async(opts:unknown)=>{seen.push(opts);return result}}} as unknown as Pick<Prisma.TransactionClient,"loyaltyCard">;
 return {source,seen};
}
test("a verified linked card is read by customer ID, returns only required fields and its points",async()=>{
 const {source,seen}=db(card);
 assert.deepEqual(await accountLoyalty("customer-a",source),{status:"active",code:card.cardCode,points:125,webToken:card.webToken});
 assert.deepEqual(seen,[{where:{customerId:"customer-a"},select:{customerId:true,active:true,verifiedAt:true,cardCode:true,points:true,webToken:true}}]);
});
test("no card data leaks to unrelated or unauthenticated customers",async()=>{
 const {source,seen}=db(card);
 assert.deepEqual(await accountLoyalty("",source),{status:"unlinked"});assert.equal(seen.length,0);
 assert.deepEqual(await accountLoyalty("customer-b",source),{status:"unlinked"});
 assert.deepEqual(await accountLoyalty("customer-a",db(null).source),{status:"unlinked"});
 assert.deepEqual(await accountLoyalty("customer-a",db({...card,customerId:null}).source),{status:"unlinked"});
});
test("unverified, blocked and malformed cards do not expose QR or private card link",async()=>{
 for(const bad of [{...card,active:false},{...card,verifiedAt:null},{...card,cardCode:"malformed"},{...card,webToken:"bad"}])
  assert.deepEqual(await accountLoyalty("customer-a",db(bad).source),{status:"unavailable"});
});
test("negative point balance displays zero",async()=>{
 const result=await accountLoyalty("customer-a",db({...card,points:-2}).source);assert.equal(result.status,"active");if(result.status==="active")assert.equal(result.points,0);
});
