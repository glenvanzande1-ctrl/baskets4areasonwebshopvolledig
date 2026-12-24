import test from "node:test";
import assert from "node:assert/strict";
import {renderToStaticMarkup} from "react-dom/server";
import {createElement} from "react";
import LoyaltyAdminQr from "../components/LoyaltyAdminQr";
import {loyaltyQr} from "../lib/loyalty-qr";

const code="B4L-00112233AABBCCDD",id="test-card-123";
let allowed=true, lookups=0, testMode=false;
let card:any={name:"Test & Klant",cardCode:code,active:true,verifiedAt:new Date(),webToken:"PRIVATE_TOKEN",email:"private@example.invalid",points:617};
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/admin")return {requireManager:async()=>allowed?{role:"MANAGER"}:null};
 if(name==="@/lib/db")return {prisma:{loyaltyCard:{findUnique:async({where,select}:any)=>{
  lookups++;assert.equal(where.id,id);assert.deepEqual(select,{name:true,cardCode:true,active:true,verifiedAt:true});
  return card;
 }}}};
 if(name==="@/lib/environment")return {isTestMode:()=>testMode};
 if(name==="next/navigation")return {redirect:(url:string)=>{throw new Error("redirect:"+url)},notFound:()=>{throw new Error("notFound")}};
 return load.call(this,name,...args);
};
const Page=require("../app/klantenkaart/afdrukken/[id]/page").default as typeof import("../app/klantenkaart/afdrukken/[id]/page").default;
Module._load=load;
const params=()=>({params:Promise.resolve({id})});
test("admin card shows the original QR and opens its own print page",()=>{
 const html=renderToStaticMarkup(createElement(LoyaltyAdminQr,{id,code}));
 assert.ok(html.includes(loyaltyQr(code).path));
 assert.match(html,/QR-code bekijken \/ afdrukken/);
 assert.match(html,/href="\/klantenkaart\/afdrukken\/test-card-123"/);
 assert.match(html,/target="_blank"/);
});
test("print is staff-only, before database lookup",async()=>{
 allowed=false;const before=lookups;
 try{await assert.rejects(Page(params()),/redirect:\/login\?next=\/admin\/klantenkaarten/);assert.equal(lookups,before)}finally{allowed=true}
});
test("print uses original QR and name; excludes sensitive/variable customer data",async()=>{
 const html=renderToStaticMarkup(await Page(params()));
 assert.ok(html.includes(loyaltyQr(code).path));
 assert.match(html,/Test &amp; Klant/);assert.match(html,new RegExp(code));
 assert.match(html,/Klantenkaart afdrukken/);
 assert.doesNotMatch(html,/PRIVATE_TOKEN|private@example\.invalid|617|niet bruikbaar|TESTKAART/);
});
test("blocked, pending and test cards carry printed status",async()=>{
 const old=card;
 try{
  card={...old,active:false};
  assert.match(renderToStaticMarkup(await Page(params())),/Geblokkeerd — niet bruikbaar/);
  card={...old,verifiedAt:null};
  assert.match(renderToStaticMarkup(await Page(params())),/Nog niet bevestigd — niet bruikbaar/);
  card=old;testMode=true;
  assert.match(renderToStaticMarkup(await Page(params())),/TESTKAART/);
 }finally{card=old;testMode=false}
});
test("missing and invalid codes cannot produce printed cards",async()=>{
 const old=card;
 try{
  card=null;await assert.rejects(Page(params()),/notFound/);
  card={...old,cardCode:"https://private.example/"};
  await assert.rejects(Page(params()),/notFound/);
  assert.doesNotMatch(renderToStaticMarkup(createElement(LoyaltyAdminQr,{id,code:card.cardCode})),/<svg|href=/);
 }finally{card=old}
});
