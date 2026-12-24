import {test} from "node:test";
import assert from "node:assert/strict";
import {renderReceiptPdf,type ReceiptSale} from "../lib/receipt-pdf";
import {writeFileSync} from "node:fs";

const fixture:ReceiptSale & {id:string}={
 id:"sale-123",saleNumber:"POS-20261224-ABCDEF",createdAt:new Date("2026-12-24T11:00:00Z"),
 status:"COMPLETED",paymentMethod:"CASH",total:"25.00",giftPaidCents:500,cashReceived:"30.00",changeDue:"10.00",
 loyaltyCardId:"loyalty",loyaltyDiscountCents:500,loyaltyEarnPoints:25,loyaltySpendPoints:100,
 user:{firstName:"Glen"},
 items:[
  {productName:"Pralinés (speciaal) – crème",variantLabel:"250 g",quantity:2,unitPrice:"10.00",taxPercentage:6,taxAmount:"0.94",lineTotal:"16.67"},
  {productName:"Geschenkmand",variantLabel:"Standaard",quantity:1,unitPrice:"10.00",taxPercentage:21,taxAmount:"1.45",lineTotal:"8.33"}
 ]
};
function checkPdf(pdf:Buffer) {
 const s=pdf.toString("ascii");
 assert.ok(s.startsWith("%PDF-1.4"));
 const start=Number(/startxref\n(\d+)/.exec(s)![1]);
 assert.equal(s.slice(start,start+4),"xref");
 // All xref byte offsets actually refer to their objects.
 const xrefs=s.slice(start).split("\n");
 for(let i=1;i<Number(xrefs[1].split(" ")[1]);i++){
  const offset=Number(xrefs[2+i].slice(0,10));
  assert.ok(s.slice(offset).startsWith(i+" 0 obj\n"));
 }
 return s;
}
test("PDF is a valid, deterministic byte stream with EUR, accents, saved totals and correct offsets",()=>{
 const pdf=renderReceiptPdf(fixture);const s=checkPdf(pdf);
 assert.deepEqual(pdf,renderReceiptPdf(fixture));
 assert.ok(s.includes("4555522032352c3030")); // EUR 25,00
 assert.ok(s.includes("5072616c696ee973")); // Pralinés
 if(process.env.RECEIPT_PDF_FIXTURE)writeFileSync(process.env.RECEIPT_PDF_FIXTURE,pdf);
});
test("long receipt wraps product details and paginates without dropping items",()=>{
 const items=Array.from({length:130},(_,i)=>({...fixture.items[0],productName:"Zeer lange productomschrijving ".repeat(5)+"item"+i}));
 const pdf=renderReceiptPdf({...fixture,items}),s=checkPdf(pdf);
 assert.ok(Number(/\/Type \/Pages \/Count (\d+)/.exec(s)![1])>1);
 assert.ok(s.includes(Buffer.from("item129").toString("hex")));
 if(process.env.RECEIPT_PDF_FIXTURE)writeFileSync(process.env.RECEIPT_PDF_FIXTURE.replace(".pdf","-long.pdf"),pdf);
});

const Module=require("node:module"),originalLoad=Module._load;
let session:any={userId:"cashier"},sale:any=fixture,lookupCount=0;
Module._load=function(request:string,...args:any[]){
 if(request==="@/lib/auth")return {getSession:async()=>session};
 if(request==="@/lib/db")return {prisma:{posSale:{findUnique:async()=>{lookupCount++;return sale;}}}};
 return originalLoad.call(this,request,...args);
};
const {POST}=require("../app/api/pos/receipt/[saleNumber]/email/route") as typeof import("../app/api/pos/receipt/[saleNumber]/email/route");
Module._load=originalLoad;
const requestKey="4f208fd1-2854-49d5-af05-d21bb948b89a";
const context={params:Promise.resolve({saleNumber:fixture.saleNumber})};
const req=(email="test@example.invalid",origin="https://example.test")=>new Request("https://example.test/api/pos/receipt/test/email",{method:"POST",headers:{"content-type":"application/json",origin},body:JSON.stringify({email,requestKey})});
test("email route requires staff, single valid email and same-origin request",async()=>{
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async()=>{throw new Error("should not send");};
 try{
  session=null;assert.equal((await POST(req(),context)).status,401);session={userId:"cashier"};
  assert.equal((await POST(req("a@b, c@d"),context)).status,400);
  assert.equal((await POST(req("test@example.invalid","https://other.invalid"),context)).status,403);
  assert.equal(lookupCount,0);
 }finally{globalThis.fetch=originalFetch;}
});
test("email includes saved PDF attachment and uses stable idempotency key on retry, not a payment",async()=>{
 const originalFetch=globalThis.fetch;
 const oldKey=process.env.RESEND_API_KEY,oldFrom=process.env.EMAIL_FROM;
 const seen:string[]=[];
 process.env.RESEND_API_KEY="test-key";process.env.EMAIL_FROM="store@example.invalid";
 try{
  globalThis.fetch=async(input,init)=>{
   assert.equal(input,"https://api.resend.com/emails");
   const body=JSON.parse(String(init?.body));
   assert.deepEqual(body.to,["test@example.invalid"]);
   assert.equal(body.attachments[0].filename,"Kassaticket-POS-20261224-ABCDEF.pdf");
   assert.deepEqual(Buffer.from(body.attachments[0].content,"base64"),renderReceiptPdf(fixture));
   seen.push(new Headers(init?.headers).get("Idempotency-Key")!);
   return Response.json({id:"email-123"});
  };
  assert.deepEqual(await (await POST(req(),context)).json(),{ok:true});
  assert.equal((await POST(req(),context)).status,200);
  assert.ok(seen[0]);assert.equal(seen[0],seen[1]);
  sale={...fixture,status:"VOIDED"};assert.equal((await POST(req(),context)).status,409);
  sale=null;assert.equal((await POST(req(),context)).status,404);
  assert.equal(seen.length,2);
  sale=fixture;
  globalThis.fetch=async()=>Response.json({error:"failed"},{status:429});
  assert.equal((await POST(req(),context)).status,502);
  globalThis.fetch=async()=>{throw new Error("network");};
  assert.equal((await POST(req(),context)).status,502);
  delete process.env.RESEND_API_KEY;
  assert.equal((await POST(req(),context)).status,503);
 }finally{
  globalThis.fetch=originalFetch;sale=fixture;
  if(oldKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=oldKey;
  if(oldFrom===undefined)delete process.env.EMAIL_FROM;else process.env.EMAIL_FROM=oldFrom;
 }
});
