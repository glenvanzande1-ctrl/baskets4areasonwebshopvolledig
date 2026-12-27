import test from "node:test";
import assert from "node:assert/strict";
import {renderToStaticMarkup} from "react-dom/server";
let session:any={customerId:"customer-a",email:"a@example.invalid"}, customer:any={id:"customer-a",firstName:"Test",lastName:"Klant",email:"a@example.invalid",phone:null};
let card:any={status:"active",code:"B4L-00112233AABBCCDD",points:125,webToken:"a".repeat(64)};
let rules={enabled:true,pointsPerEuro:1,rewardPoints:100,rewardCents:500},seen:string[]=[];
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/customer-auth")return {getCustomerSession:async()=>session};
 if(name==="@/lib/db")return {prisma:{customer:{findUnique:async({where}:any)=>customer?.id===where.id?customer:null}}};
 if(name==="@/lib/account-loyalty")return {accountLoyalty:async(id:string)=>{seen.push(id);return card;}};
 if(name==="@/lib/loyalty")return {loyaltyRules:async()=>rules};
 if(name==="@/components/StoreHeader")return {default:()=>null,__esModule:true};
 if(name==="next/navigation")return {useRouter:()=>({refresh:()=>{}}),redirect:(url:string)=>{throw new Error("redirect:"+url)}};
 return load.call(this,name,...args);
};
const Account=require("../app/account/page").default as typeof import("../app/account/page").default;
Module._load=load;
test("account render shows QR, accessible code, points, and card link",async()=>{
 const html=renderToStaticMarkup(await Account());
 assert.match(html,/QR-code klantenkaart/);assert.match(html,/125/);assert.match(html,/B4L-00112233AABBCCDD/);assert.match(html,/Bekijk kaart en puntenhistoriek/);
 assert.deepEqual(seen,["customer-a"]);
});
test("no QR or private link when unlinked, blocked, or program paused",async()=>{
 for(const status of ["unlinked","unavailable"]){
  const old=card;card={status};const html=renderToStaticMarkup(await Account());assert.doesNotMatch(html,/QR-code klantenkaart|B4L-00112233AABBCCDD|\/klantenkaart\/a{64}/);card=old;
 }
 rules.enabled=false;const html=renderToStaticMarkup(await Account());assert.match(html,/tijdelijk gepauzeerd/);assert.doesNotMatch(html,/QR-code klantenkaart|\/klantenkaart\/a{64}/);rules.enabled=true;
});
test("account requires authenticated and existing customer before card lookup",async()=>{
 const initial=seen.length;session=null;await assert.rejects(Account(),/redirect:\/account\/login/);assert.equal(seen.length,initial);
 session={customerId:"customer-a",email:"a@example.invalid"};customer=null;await assert.rejects(Account(),/redirect:\/account\/login/);assert.equal(seen.length,initial);
});
