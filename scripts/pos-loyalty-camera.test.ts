import test from "node:test";
import assert from "node:assert/strict";
import {makeReader,scannedLoyaltyCode} from "../lib/barcode-reader";
import {code128,DEFAULT_LOYALTY} from "../lib/loyalty-rules";
import {BinaryBitmap,HybridBinarizer,RGBLuminanceSource,BarcodeFormat} from "@zxing/library";

const example="B4L-00112233AABBCCDD";
test("decodes the actual digital loyalty card Code128 barcode",async()=>{
 const {bars,width}=code128(example);
 const scale=3,w=width*scale,h=100,pixels=new Uint8ClampedArray(w*h).fill(255);
 for(const bar of bars)for(let y=0;y<h;y++)pixels.fill(0,y*w+bar.x*scale,y*w+(bar.x+bar.width)*scale);
 const image=new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels,w,h)));
 const decoded=(await makeReader("loyalty")).decodeBitmap(image);
 assert.equal(decoded.getBarcodeFormat(),BarcodeFormat.CODE_128);
 assert.equal(scannedLoyaltyCode(decoded.getText()),example);
});
test("card camera accepts only canonical B4L card codes and normalizes case",()=>{
 assert.equal(scannedLoyaltyCode(example.toLowerCase()),example);
 assert.equal(scannedLoyaltyCode(" "+example+" "),example);
 for(const wrong of ["100001","4006381333931","B4A-GC-123456","https://example.test/klantenkaart/"+example,example+"1",example.slice(0,-1),example+"\n","B4L-00112233AABBCCDG",""])assert.equal(scannedLoyaltyCode(wrong),null);
});
const Module=require("node:module"),load=Module._load;
let session:any={userId:"cashier",role:"CASHIER"},card:any={name:"Testklant",points:125,active:true,verifiedAt:new Date()},rules={...DEFAULT_LOYALTY},seen:string[]=[];
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/auth")return {getSession:async()=>session};
 if(name==="@/lib/db")return {prisma:{loyaltyCard:{findUnique:async({where}:any)=>{seen.push(where.cardCode);return where.cardCode===example?card:null;}}}};
 if(name==="@/lib/loyalty")return {loyaltyRules:async()=>rules,normalizeCard:(v:string)=>v.trim().toUpperCase(),validCardCode:(v:string)=>/^B4L-[A-F0-9]{16}$/.test(v)};
 return load.call(this,name,...args);
};
const {POST}=require("../app/api/pos/loyalty/route") as typeof import("../app/api/pos/loyalty/route");
Module._load=load;
const req=(code:string)=>new Request("https://example.test/api/pos/loyalty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});
test("scanned customer lookup is read-only and requires staff",async()=>{
 session=null;assert.equal((await POST(req(example))).status,403);assert.equal(seen.length,0);
 session={userId:"cashier",role:"CASHIER"};
 assert.equal((await POST(req("100001"))).status,404);assert.equal(seen.length,0);
 const response=await POST(req(scannedLoyaltyCode(example)!));
 assert.equal(response.status,200);assert.deepEqual(seen,[example]);
 assert.deepEqual(await response.json(),{code:example,name:"Testklant",points:125,rewardPoints:rules.rewardPoints,rewardCents:rules.rewardCents,pointsPerEuro:rules.pointsPerEuro,businessDetails:null});
});
test("unverified, disabled and unknown cards are refused",async()=>{
 card={...card,active:false};assert.equal((await POST(req(example))).status,404);
 card={...card,active:true,verifiedAt:null};assert.equal((await POST(req(example))).status,404);
 card={...card,verifiedAt:new Date()};rules={...rules,enabled:false};assert.equal((await POST(req(example))).status,404);
 rules={...rules,enabled:true};assert.equal((await POST(req("B4L-0000000000000000"))).status,404);
});
