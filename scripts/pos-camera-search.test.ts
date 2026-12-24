import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

// Isolated route tests: no database or payment service connections.
const Module=require("node:module");
const originalLoad=Module._load;
let session:any={userId:"cashier",role:"CASHIER"};
let seenBarcode:string|null=null;
let rows:any[]=[];
let variant:any=null;
const productVariant={
  findUnique:async({where}:any)=>{seenBarcode=where.barcode;return variant?.barcode===where.barcode?variant:null;},
  findMany:async()=>rows,
};
Module._load=function(request:string,...args:any[]){
  if(request==="@/lib/auth")return {getSession:async()=>session};
  if(request==="@/lib/db")return {prisma:{productVariant,inventoryLocation:{findFirst:async()=>({id:"store"})}}};
  return originalLoad.call(this,request,...args);
};
const {GET}=require("../app/api/pos/search/route") as typeof import("../app/api/pos/search/route");
Module._load=originalLoad;
const request=(barcode:string)=>new NextRequest("https://example.test/api/pos/search?barcode="+encodeURIComponent(barcode));
const fixture={id:"v",barcode:"001234",sku:"SKU-01",active:true,product:{name:"Pralines",active:true},taxRate:{percentage:21},price:"4.50",trackInventory:true,inventoryStocks:[{onHand:5,reserved:2}],color:null,size:null,weightGrams:null};

test("camera lookup requires staff authentication",async()=>{
  session=null;
  assert.equal((await GET(request("001234"))).status,401);
  session={userId:"cashier",role:"CASHIER"};
});
test("camera lookup uses exact barcode, keeps zeroes and stock availability",async()=>{
  variant=fixture;
  const r=await GET(request("001234"));
  const body=await r.json();
  assert.equal(seenBarcode,"001234");
  assert.equal(body.exact,"v");
  assert.equal(body.results[0].price,4.5);
  assert.equal(body.results[0].available,3);
  assert.equal(body.results[0].barcode,"001234");
});
test("camera lookup does not fall back to partial name or SKU",async()=>{
  rows=[fixture];
  const body=await (await GET(request("SKU-01"))).json();
  assert.deepEqual(body,{exact:null,results:[]});
  assert.deepEqual(await (await GET(request("1234"))).json(),{exact:null,results:[]});
});
test("inactive product and invalid barcode cannot be scanned into a sale",async()=>{
  variant={...fixture,product:{...fixture.product,active:false}};
  assert.equal((await GET(request("001234"))).status,400);
  assert.equal((await GET(request("123\n"))).status,400);
  variant=fixture;
});
test("ordinary search mode continues to return matching products",async()=>{
  const r=await GET(new NextRequest("https://example.test/api/pos/search?q=Pralines"));
  assert.equal((await r.json()).results[0].id,"v");
});
