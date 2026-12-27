import test from "node:test";
import assert from "node:assert/strict";
import {emailTestTypes} from "../lib/email-test-types";
import {exampleMail} from "../lib/email-tests";

test("all ten templates use fictitious data, test label, no live confirmation links or tokens",async()=>{
 for(const {id} of emailTestTypes){
  const m=await exampleMail(id);assert.ok(m.subject.startsWith("[TEST] "));assert.match(m.html,/TESTMAIL/);
  assert.doesNotMatch(m.html,/href=/);assert.doesNotMatch(m.html,/token=/);
  if(id==="gift")assert.match(m.html,/TEST-NIET-GELDIG/);
  if(id==="receipt"){
   assert.equal(m.attachments?.length,1);assert.match(m.attachments![0].filename,/^TEST-Kassaticket/);
   const pdf=Buffer.from(m.attachments![0].content,"base64").toString("ascii");
   assert.match(pdf,/^%PDF-1.4/);assert.ok(pdf.includes(Buffer.from("TESTTICKET - NIET GELDIG").toString("hex")));
  }else if(id==="newsletter-confirm"){
   assert.equal(m.attachments?.length,1);assert.equal(m.attachments?.[0].content_id,"discount-qr");assert.match(m.html,/cid:discount-qr/);
  }else assert.equal(m.attachments,undefined);
 }
});
const Module=require("node:module"), originalLoad=Module._load;
let session:any={userId:"admin",role:"ADMIN"};
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/admin")return {requireAdmin:async()=>session?.role==="ADMIN"?session:null};
 if(name==="@/lib/db"||name==="@/lib/billit"||name==="@/lib/orders"||name==="@/lib/pos")throw new Error("test route must not use production writes");
 return originalLoad.call(this,name,...args);
};
const {POST}=require("../app/api/admin/email-tests/route") as typeof import("../app/api/admin/email-tests/route");
Module._load=originalLoad;
const url="https://example.test/api/admin/email-tests";
const key="4f208fd1-2854-49d5-af05-d21bb948b89a";
const req=(data:Record<string,unknown>={},origin="https://example.test")=>new Request(url,{method:"POST",headers:{"Content-Type":"application/json",origin},body:JSON.stringify({type:"receipt",email:"tester@example.com",requestKey:key,test:true,...data})});
test("route requires admin, same origin, explicit test flag, and one destination",async()=>{
 const saved=globalThis.fetch; globalThis.fetch=async()=>{throw new Error("must not send");};
 try{
  session=null;assert.equal((await POST(req())).status,403);
  session={role:"MANAGER"};assert.equal((await POST(req())).status,403);
  session={role:"ADMIN",userId:"admin"};
  assert.equal((await POST(req({},"https://other.invalid"))).status,403);
  assert.equal((await POST(req({test:false}))).status,400);
  assert.equal((await POST(req({type:"unknown"}))).status,400);
  assert.equal((await POST(req({email:"a@b.com,c@d.com"}))).status,400);
  assert.equal((await POST(req({bcc:["other@example.com"]}))).status,400);
 }finally{globalThis.fetch=saved;}
});
test("only Resend is contacted, test receipt with PDF, stable retry and honest failure",async()=>{
 const saved=globalThis.fetch;const before={RESEND_API_KEY:process.env.RESEND_API_KEY,EMAIL_FROM:process.env.EMAIL_FROM};
 const calls:{key:string|null,body:string}[]=[];
 process.env.RESEND_API_KEY="fake";process.env.EMAIL_FROM="store@example.com";
 try{
  globalThis.fetch=async(input,init)=>{
   assert.equal(input,"https://api.resend.com/emails");
   const body=JSON.parse(String(init?.body));assert.deepEqual(body.to,["tester@example.com"]);
   assert.equal(body.bcc,undefined);assert.equal(body.cc,undefined);assert.match(body.subject,/^\[TEST\]/);
   assert.match(body.attachments[0].filename,/^TEST-/);calls.push({key:new Headers(init?.headers).get("Idempotency-Key"),body:String(init?.body)});
   return Response.json({id:"test-message"});
  };
  assert.deepEqual(await (await POST(req())).json(),{ok:true,recipient:"tester@example.com",id:"test-message"});
  assert.equal((await POST(req())).status,200);assert.deepEqual(calls[0],calls[1]);
  globalThis.fetch=async()=>Response.json({message:"denied"},{status:403});
  assert.equal((await POST(req())).status,502);
  globalThis.fetch=async()=>{throw new Error("network");};assert.equal((await POST(req())).status,502);
  delete process.env.RESEND_API_KEY;assert.equal((await POST(req())).status,503);
 }finally{globalThis.fetch=saved;for(const [k,v] of Object.entries(before))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});

test("test errors show safe provider details without exposing API keys",async()=>{
 const saved=globalThis.fetch;
 const env={RESEND_API_KEY:process.env.RESEND_API_KEY,EMAIL_FROM:process.env.EMAIL_FROM};
 process.env.RESEND_API_KEY="re_fakeSecret123";process.env.EMAIL_FROM="store@example.com";
 try{
  globalThis.fetch=async()=>Response.json({name:"validation_error",message:"Invalid from address; Bearer re_fakeSecret123"},{status:400});
  const response=await POST(req());
  assert.equal(response.status,502);
  const data=await response.json();
  assert.match(data.error,/HTTP 400.*validation_error.*Invalid from address/);
  assert.doesNotMatch(data.error,/re_fakeSecret123/);
  globalThis.fetch=async()=>{throw new Error("should not send quoted env values");};
  process.env.EMAIL_FROM='"Baskets4areason <store@example.com>"';
  const config=await POST(req());assert.equal(config.status,503);assert.match((await config.json()).error,/aanhalingstekens/);
  process.env.EMAIL_FROM="store@example.com";process.env.RESEND_API_KEY='"re_fakeSecret123"';
  const secret=await POST(req());assert.equal(secret.status,503);assert.match((await secret.json()).error,/aanhalingstekens/);
 }finally{globalThis.fetch=saved;for(const [k,v] of Object.entries(env))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
