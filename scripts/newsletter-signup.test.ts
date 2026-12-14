import test from "node:test";
import assert from "node:assert/strict";
import {mailSettings,subscribe,NewsletterSignupError} from "../lib/newsletter";
import {prisma} from "../lib/db";

test("signup uses existing public URL fallback and rejects malformed config",()=>{
 const keys=["APP_URL","NEXT_PUBLIC_APP_URL","RESEND_API_KEY","EMAIL_FROM","NEWSLETTER_FROM"] as const;
 const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  delete process.env.APP_URL;delete process.env.NEWSLETTER_FROM;
  process.env.NEXT_PUBLIC_APP_URL="https://example.com/";
  process.env.RESEND_API_KEY="test-key";process.env.EMAIL_FROM="test@example.com";
  assert.equal(mailSettings().base,"https://example.com");
  process.env.APP_URL="not a URL";
  assert.throws(()=>mailSettings(),(e:unknown)=>e instanceof NewsletterSignupError&&e.code==="NL-CONFIG");
 }finally{for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}}
});

test("rejected confirmation is not reported as success on immediate retry",async()=>{
 const keys=["APP_URL","RESEND_API_KEY","EMAIL_FROM","NEWSLETTER_FROM"] as const;
 const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 const originalFetch=globalThis.fetch;
 const originalTx=prisma.$transaction,originalUpdate=prisma.newsletterSubscriber.updateMany;
 let row:Record<string,unknown>|null=null;
 try{
  process.env.APP_URL="https://example.com";process.env.RESEND_API_KEY="test-key";process.env.EMAIL_FROM="test@example.com";delete process.env.NEWSLETTER_FROM;
  const tx={newsletterSubscriber:{findUnique:async()=>row,count:async()=>0,upsert:async({create}:{create:Record<string,unknown>})=>{row={status:"PENDING",...create};return row}}};
  Object.defineProperty(prisma,"$transaction",{configurable:true,value:async(fn:(v:unknown)=>unknown)=>fn(tx)});
  Object.defineProperty(prisma.newsletterSubscriber,"updateMany",{configurable:true,value:async({data}:{data:Record<string,unknown>})=>{row={...row,...data};return {count:1}}});
  globalThis.fetch=async()=>new Response("rejected",{status:403});
  await assert.rejects(subscribe("test@example.com"),(e:unknown)=>e instanceof NewsletterSignupError&&e.code==="NL-MAIL");
  assert.equal((row as Record<string,unknown>|null)?.confirmTokenHash,null);
  await assert.rejects(subscribe("test@example.com"),(e:unknown)=>e instanceof NewsletterSignupError&&e.code==="NL-WAIT");
 }finally{
  globalThis.fetch=originalFetch;
  Object.defineProperty(prisma,"$transaction",{configurable:true,value:originalTx});
  Object.defineProperty(prisma.newsletterSubscriber,"updateMany",{configurable:true,value:originalUpdate});
  for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}
 }
});
