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

test("single opt-in issues one coupon, retries same coupon and stops at cutoff",async()=>{
 const keys=["APP_URL","RESEND_API_KEY","EMAIL_FROM","NEWSLETTER_FROM","APP_MODE"] as const;
 const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 const originalFetch=globalThis.fetch, originalTx=prisma.$transaction, originalUpdate=prisma.discountCode.update;
 let row:any=null, coupon:any=null, mail:any[]=[];
 try{
  process.env.APP_URL="https://example.com";process.env.RESEND_API_KEY="test-key";process.env.EMAIL_FROM="test@example.com";delete process.env.NEWSLETTER_FROM;delete process.env.APP_MODE;
  const tx={newsletterSubscriber:{findUnique:async()=>row,count:async()=>0,upsert:async({create,update}:any)=>row=row?{...row,...update}:{id:"subscriber",...create},update:async({data}:any)=>row={...row,...data}},
   discountCode:{findUnique:async()=>coupon,create:async({data}:any)=>coupon={id:"discount",usedCount:0,...data},update:async({data}:any)=>coupon={...coupon,...data}}};
  Object.defineProperty(prisma,"$transaction",{configurable:true,value:async(fn:any)=>fn(tx)});
  Object.defineProperty(prisma.discountCode,"update",{configurable:true,value:tx.discountCode.update});
  globalThis.fetch=async(_url,init)=>{mail.push(JSON.parse(String(init?.body)));return mail.length===1?new Response("rejected",{status:403}):Response.json({id:"test-accepted"})};
  const now=new Date("2026-12-27T12:00:00Z");
  assert.deepEqual(await subscribe("TEST@example.com",now),{promo:true,mailPending:true});
  assert.equal(row.status,"ACTIVE");assert.equal(row.email,"test@example.com");assert.equal(row.confirmTokenHash,null);
  assert.equal(coupon.maxUses,1);assert.equal(coupon.value,10);assert.equal(coupon.endsAt.toISOString(),"2027-01-30T22:59:59.999Z");
  const code=coupon.code;assert.ok(mail[0].html.includes(code));assert.ok(!mail[0].html.includes("/nieuwsbrief/bevestigen"));
  assert.deepEqual(await subscribe("test@example.com",now),{promo:true,mailPending:true});assert.equal(mail.length,1);
  assert.deepEqual(await subscribe("test@example.com",new Date(now.getTime()+900001)),{promo:true,mailPending:false});
  assert.equal(coupon.code,code);assert.ok(mail[1].html.includes(code));
  await subscribe("test@example.com",new Date(now.getTime()+1800000));assert.equal(mail.length,2);
  row=null;coupon=null;
  assert.deepEqual(await subscribe("new@example.com",new Date("2027-01-30T23:00:00Z")),{promo:false,mailPending:false});
  assert.equal(row.status,"ACTIVE");assert.equal(coupon,null);assert.equal(mail.length,2);
 }finally{
  globalThis.fetch=originalFetch;
  Object.defineProperty(prisma,"$transaction",{configurable:true,value:originalTx});
  Object.defineProperty(prisma.discountCode,"update",{configurable:true,value:originalUpdate});
  for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k]}
 }
});
