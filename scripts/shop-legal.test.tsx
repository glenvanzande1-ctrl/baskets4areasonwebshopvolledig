import test from "node:test";
import assert from "node:assert/strict";
import {renderToStaticMarkup} from "react-dom/server";
import {readFileSync,existsSync} from "node:fs";
import StoreFooter,{PaymentBadges} from "../components/StoreFooter";
import {policyLinks,businessInfo} from "../lib/shop-legal";
import {getFooterPayments,trustedPaymentImage} from "../lib/footer-payments";

test("every footer link has a page and contact details are correct",()=>{
 const originalKey=process.env.MOLLIE_API_KEY;delete process.env.MOLLIE_API_KEY;
 try{
  const html=renderToStaticMarkup(<StoreFooter/>);
  for(const {href,label} of policyLinks){assert.ok(html.includes('href="'+href+'"'));assert.ok(html.includes(label));assert.ok(existsSync("app"+href+"/page.tsx"));}
  assert.match(html,/info@baskets4areason\.be/);assert.match(html,/Zandberg 10/);
  assert.equal(businessInfo.vat,"BE 0669.664.640");
 }finally{if(originalKey!==undefined)process.env.MOLLIE_API_KEY=originalKey;}
});
test("footer badges only show supplied methods, use accessible image labels, and have a fallback",()=>{
 const html=renderToStaticMarkup(<PaymentBadges methods={[{id:"bancontact",label:"Bancontact",image:"data:image/png;base64,abc"},{id:"creditcard",label:"Creditcard",image:null}]}/>);
 assert.match(html,/alt="Bancontact"/);assert.match(html,/Creditcard/);assert.doesNotMatch(html,/PayPal|Apple Pay/);
 assert.match(renderToStaticMarkup(<PaymentBadges methods={[]}/>),/Mollie/);
});
test("only trusted provider icon paths are accepted",()=>{
 assert.equal(trustedPaymentImage("https://mollie.com/external/icons/payment-methods/bancontact%402x.png"),"https://www.mollie.com/external/icons/payment-methods/bancontact%402x.png");
 for(const bad of ["http://mollie.com/external/icons/payment-methods/a.png","https://mollie.com.evil.example/external/icons/payment-methods/x.png","https://mollie.com/external/icons/payment-methods/x.svg","https://mollie.com/other.png","https://mollie.com/external/icons/payment-methods/x.png?secret=test","https://mollie.com:8080/external/icons/payment-methods/x.png"])assert.equal(trustedPaymentImage(bad),null);
});
test("live profile read is cached, filters inactive methods, server-side images and no secret in HTML; test mode fails closed",async()=>{
 const vars=["APP_MODE","MOLLIE_API_KEY","TEST_SUPABASE_PROJECT_REF","TEST_EMAIL_TO"];
 const env=Object.fromEntries(vars.map(k=>[k,process.env[k]]));const orig=globalThis.fetch;
 let calls:string[]=[];
 try{
  delete process.env.TEST_SUPABASE_PROJECT_REF;delete process.env.TEST_EMAIL_TO;process.env.APP_MODE="test";process.env.MOLLIE_API_KEY="live_FakeExample";
  globalThis.fetch=async()=>{throw new Error("test mode must not contact Mollie");};
  assert.deepEqual(await getFooterPayments(),[]);
  process.env.APP_MODE="live";
  globalThis.fetch=async(input,init)=>{
   const url=String(input);calls.push(url);
   if(url.startsWith("https://api.mollie.com/")){
    assert.equal(new Headers(init?.headers).get("Authorization"),"Bearer live_FakeExample");
    return Response.json({_embedded:{methods:[
     {id:"bancontact",description:"Bancontact",status:"activated",image:{size2x:"https://mollie.com/external/icons/payment-methods/bancontact%402x.png"}},
     {id:"paypal",description:"PayPal",status:"pending-review"},
     {id:"creditcard",description:"Kaart",status:"activated",image:{size2x:"https://evil.example/x.png"}},
     {id:"pointofsale",description:"Terminal",status:"activated"}
    ]}});
   }
   assert.equal(new Headers(init?.headers).get("Authorization"),null);
   assert.equal(url,"https://www.mollie.com/external/icons/payment-methods/bancontact%402x.png");
   return new Response(new Uint8Array([137,80,78,71,13,10,26,10,1,2]),{headers:{"content-type":"image/png"}});
  };
  const methods=await getFooterPayments();assert.equal(methods.length,2);assert.equal(methods[0].id,"bancontact");assert.match(methods[0].image!,/^data:image\/png;base64,/);assert.equal(methods[1].image,null);
  assert.deepEqual(await getFooterPayments(),methods);assert.equal(calls.length,2);
  assert.doesNotMatch(renderToStaticMarkup(<PaymentBadges methods={methods}/>),/live_FakeExample/);
  process.env.MOLLIE_API_KEY="live_OtherProfile";globalThis.fetch=async()=>new Response(null,{status:503});assert.deepEqual(await getFooterPayments(),[]);
 }finally{globalThis.fetch=orig;for(const k of vars){if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}}
});
test("storefront styles are scoped and the key policy facts are present",()=>{
 const css=readFileSync("app/shop-legal.css","utf8");
 assert.match(css,/@media\(max-width:700px\)/);assert.doesNotMatch(css,/\.admin-|\.pos-/);
 const refunds=readFileSync("app/terugbetalingsbeleid/page.tsx","utf8");
 assert.match(refunds,/14 kalenderdagen/);assert.match(refunds,/Niet alle voeding of chocolade is automatisch uitgesloten/);
 const shipping=readFileSync("app/verzendbeleid/page.tsx","utf8");
 assert.match(shipping,/storeSettings.findUnique/);assert.match(shipping,/deliveryFee/);assert.match(shipping,/freeDeliveryFrom/);
});
