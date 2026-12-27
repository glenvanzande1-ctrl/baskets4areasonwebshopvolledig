import {test} from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import {Prisma} from "@prisma/client";
let session:any={customerId:"customer-a"},saved:any,where:any;
const old={id:"customer-a",active:true,email:"old@example.invalid",passwordHash:bcrypt.hashSync("test-password",4)};
const Module=require("node:module"),load=Module._load;
Module._load=function(name:string,...args:any[]){
 if(name==="@/lib/customer-auth")return {getCustomerSession:async()=>session,createCustomerSessionToken:async()=> "fake-token",CUSTOMER_SESSION_COOKIE:"test-cookie"};
 if(name==="@/lib/db")return {prisma:{customer:{findUnique:async()=>old,updateMany:async(v:any)=>{saved=v.data;where=v.where;return{count:1}}}}};
 return load.call(this,name,...args);
};
const {POST}=require("../app/api/customer/profile/route") as typeof import("../app/api/customer/profile/route");Module._load=load;
const billing={companyName:"Test BV",vatNumber:"BE0123456749",street:"Teststraat",houseNumber:"7",box:"",postalCode:"9240",city:"Zele",country:"BE",email:"factuur@example.invalid"};
const profile={firstName:"Jan",lastName:"Test",email:old.email,phone:"",businessDetails:billing};
const req=(data:any)=>new Request("https://example.invalid/api/customer/profile",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
test("profile update is limited to authenticated customer and validates invoice details",async()=>{
 assert.equal((await POST(req({...profile,customerId:"other"}))).status,200);assert.equal(where.id,"customer-a");assert.equal(saved.businessDetails.vatNumber,billing.vatNumber);
 assert.equal((await POST(req({...profile,businessDetails:{...billing,vatNumber:"BE123"}}))).status,400);
 session=null;assert.equal((await POST(req(profile))).status,401);session={customerId:"customer-a"};
});
test("email change requires current password and private profile clears business data",async()=>{
 assert.equal((await POST(req({...profile,email:"new@example.invalid"}))).status,400);
 const r=await POST(req({...profile,email:"new@example.invalid",currentPassword:"test-password",businessDetails:null}));
 assert.equal(r.status,200);assert.equal(saved.email,"new@example.invalid");assert.equal(saved.businessDetails,Prisma.DbNull);assert.match(r.headers.get("set-cookie")||"",/test-cookie/);
});
