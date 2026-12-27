import test from "node:test";
import assert from "node:assert/strict";
import {billingFromCard,emptyPosBusiness} from "../lib/pos-business-autofill";
import {DEFAULT_LOYALTY} from "../lib/loyalty-rules";

const example="B4L-00112233AABBCCDD";
const billing={companyName:"Test BV",vatNumber:"BE0123456749",street:"Teststraat",houseNumber:"7",box:"A",postalCode:"9240",city:"Zele",country:"BE",email:"factuur@example.invalid"};
let session:any={userId:"cashier",role:"CASHIER"},card:any={name:"Testklant",points:125,active:true,verifiedAt:new Date(),customerId:"customer-a"},customer:any={id:"customer-a",active:true,businessDetails:billing,passwordHash:"not-returned"},rules={...DEFAULT_LOYALTY};
const seen:any[]=[];
let reads=0;
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/auth")return {getSession:async()=>session};
 if(name==="@/lib/db")return {prisma:{
  loyaltyCard:{findUnique:async({where}:any)=>{reads++;return where.cardCode===example?card:null;}},
  customer:{findUnique:async(args:any)=>{seen.push(args);return customer?.id===args.where.id?customer:null;}}
 }};
 if(name==="@/lib/loyalty")return {loyaltyRules:async()=>rules,normalizeCard:(v:string)=>v.trim().toUpperCase(),validCardCode:(v:string)=>/^B4L-[A-F0-9]{16}$/.test(v)};
 return load.call(this,name,...args);
};
const {POST}=require("../app/api/pos/loyalty/route") as typeof import("../app/api/pos/loyalty/route");
Module._load=load;
const req=(code=example,extra:Record<string,string>={})=>new Request("https://example.invalid/api/pos/loyalty",{method:"POST",headers:{"Content-Type":"application/json",...extra},body:JSON.stringify({code,customerId:"other",email:"other@example.invalid"})});
test("linked verified card returns only the account's business billing fields and keeps points",async()=>{
 const r=await POST(req());
 assert.equal(r.status,200);assert.equal(r.headers.get("cache-control"),"no-store");
 const data=await r.json();assert.deepEqual(data.businessDetails,billing);assert.equal(data.points,125);assert.equal(data.code,example);
 assert.equal(data.customerId,undefined);assert.equal(data.passwordHash,undefined);
 assert.deepEqual(seen.at(-1),{where:{id:"customer-a"},select:{active:true,businessDetails:true}});
 const state=billingFromCard(data.businessDetails);assert.equal(state.business,true);assert.equal(state.fromCard,true);assert.deepEqual(state.billing,billing);
});
test("unlinked card is never matched by email; private / inactive / missing customer does not fill details",async()=>{
 const before=seen.length;
 card={...card,customerId:null,email:"factuur@example.invalid"};
 const d=await (await POST(req())).json();assert.equal(d.businessDetails,null);assert.equal(seen.length,before);
 card={...card,customerId:"customer-a"};
 for(const c of [{id:"customer-a",active:true,businessDetails:null},{id:"customer-a",active:false,businessDetails:billing},null,{id:"customer-a",active:true,businessDetails:{vatNumber:"bad"}}]){
  customer=c;const r=await POST(req());assert.equal(r.status,200);assert.equal((await r.json()).businessDetails,null);
 }
});
test("no staff or cross-site request cannot read personal billing details",async()=>{
 const before=reads;
 session=null;assert.equal((await POST(req())).status,403);
 session={userId:"cashier",role:"CASHIER"};assert.equal((await POST(req(example,{origin:"https://other.invalid"}))).status,403);
 assert.equal((await POST(req(example,{"sec-fetch-site":"cross-site"}))).status,403);
 assert.equal(reads,before);
});
test("inactive / unverified card or disabled program never even looks up billing",async()=>{
 const before=seen.length;
 for(const c of [{...card,active:false},{...card,active:true,verifiedAt:null}]){
  card=c;assert.equal((await POST(req())).status,404);
 }
 card={...card,active:true,verifiedAt:new Date()};rules={...rules,enabled:false};
 assert.equal((await POST(req())).status,404);rules={...rules,enabled:true};
 assert.equal((await POST(req("bad"))).status,404);
 assert.equal(seen.length,before);
});
test("new customer, private card, removal or invalid data never reuses prior billing state",()=>{
 const a=billingFromCard(billing);
 assert.equal(a.business,true);
 const next=billingFromCard({...billing,companyName:"Another BV"});assert.equal(next.billing.companyName,"Another BV");assert.equal(a.billing.companyName,"Test BV");
 for(const bad of [null,undefined,{...billing,vatNumber:"bad"}]){
  const state=billingFromCard(bad);assert.deepEqual(state,emptyPosBusiness());assert.equal(state.billing.companyName,"");
 }
 assert.equal(emptyPosBusiness().billing.email,"");assert.equal(emptyPosBusiness().business,false);
});
