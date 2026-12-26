import test from "node:test";
import assert from "node:assert/strict";
import {renderToPipeableStream} from "react-dom/server";
import {Writable} from "node:stream";
import {readFileSync} from "node:fs";
import type {ReactNode} from "react";

const category={id:"cat1",slug:"ontbijt",name:"Ontbijtmanden",products:[{images:[{url:"/fixture-photo.jpg"}]}]};
const products=[
 {id:"p1",slug:"ontbijt-luxe",name:"Luxe ontbijtmand",category,images:[{url:"/fixture-photo.jpg",altText:"Ontbijtmand"}],variants:[{price:35}]},
 {id:"p2",slug:"ontbijt-mini",name:"Mini ontbijtmand",category,images:[],variants:[{price:15}]}
];
let catalogArgs:any=null, empty=false;
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/db")return {prisma:{product:{findMany:async(query:any)=>{catalogArgs=query;return empty?[]:products}},category:{findMany:async()=>[category]}}};
 if(name==="@/lib/cart")return {readCart:async()=>({items:[{quantity:2},{quantity:1}]})};
 if(name==="@/lib/customer-auth")return {getCustomerSession:async()=>null};
 return load.call(this,name,...args);
};
const Home=require("../app/page").default as typeof import("../app/page").default;
const Catalog=require("../app/producten/page").default as typeof import("../app/producten/page").default;
Module._load=load;
function render(node:ReactNode):Promise<string>{
 return new Promise((resolve,reject)=>{
  let html="";
  const sink=new Writable({write(chunk,_encoding,callback){html+=chunk.toString();callback()}});
  sink.on("finish",()=>resolve(html));sink.on("error",reject);
  const stream=renderToPipeableStream(node,{onAllReady(){stream.pipe(sink)},onError:reject,onShellError:reject});
 });
}
test("home uses the current inventory, existing links and newsletter form",async()=>{
 const html=await render(await Home());
 for(const value of ["Luxe ontbijtmand","Mini ontbijtmand","35,00","/product/ontbijt-luxe","/producten?categorie=ontbijt","/cadeaubon","/klantenkaart","/account/login","/winkelmand","Winkelmand, 3 artikelen","nieuwsbrief","/storefront-hero.png","/baskets4areason-logo.png"]) assert.ok(html.includes(value),value);
 assert.ok(catalogArgs.where.active);assert.ok(catalogArgs.where.variants.some.active);
 assert.doesNotMatch(html,/★★★★★|Bestsellers|Favorieten/);
});
test("catalog keeps filters and sorts by displayed minimum price",async()=>{
 const html=await render(await Catalog({searchParams:Promise.resolve({categorie:"ontbijt",q:"mand",sort:"price-asc"})}));
 assert.ok(html.indexOf("Mini ontbijtmand")<html.indexOf("Luxe ontbijtmand"));
 assert.equal(catalogArgs.where.category.slug,"ontbijt");assert.equal(catalogArgs.where.OR[0].name.contains,"mand");
 assert.match(html,/name="categorie" value="ontbijt"/);assert.match(html,/name="q" value="mand"/);assert.match(html,/sort=price-asc/);
 assert.match(html,/2 producten/);
 const newest=await render(await Catalog({searchParams:Promise.resolve({sort:"new"})}));
 assert.equal(catalogArgs.orderBy.createdAt,"desc");assert.match(newest,/Nieuwste eerst/);
});
test("empty catalog and homepage have useful states",async()=>{
 empty=true;
 try{
  assert.match(await render(await Home()),/Onze collectie wordt binnenkort aangevuld/);
  assert.match(await render(await Catalog({searchParams:Promise.resolve({q:"niets"})})),/Geen producten gevonden/);
 }finally{empty=false}
});
test("new stylesheet scopes customer page overrides and includes mobile layout",()=>{
 const css=readFileSync("app/boutique.css","utf8");
 assert.match(css,/body:has\(\.boutique-header\) \.store-main/);
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/repeat\(2,minmax\(0,1fr\)\)/);
 assert.doesNotMatch(css,/\.admin-|\.pos-|\.receipt-page/);
});
