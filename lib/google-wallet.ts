import {after} from "next/server";
import {createSign} from "node:crypto";
import {prisma} from "@/lib/db";
export function googleConfig(){
 const issuer=process.env.GOOGLE_WALLET_ISSUER_ID,klass=process.env.GOOGLE_WALLET_CLASS_ID,email=process.env.GOOGLE_WALLET_CLIENT_EMAIL,key=process.env.GOOGLE_WALLET_PRIVATE_KEY?.replace(/\\n/g,"\n");
 const base=process.env.APP_URL||process.env.NEXT_PUBLIC_APP_URL;
 if(!issuer||!klass||!email||!key||!base||!klass.startsWith(issuer+"."))return null;
 try{const u=new URL(base);if(u.protocol!=="https:")return null;return {issuer,klass,email,key,origin:u.origin}}catch{return null}
}
function signed(payload:unknown,key:string){
 const part=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString("base64url");
 const body=part({alg:"RS256",typ:"JWT"})+"."+part(payload);
 return body+"."+createSign("RSA-SHA256").update(body).sign(key).toString("base64url");
}
async function accessToken(c:NonNullable<ReturnType<typeof googleConfig>>){
 const iat=Math.floor(Date.now()/1000);
 const assertion=signed({iss:c.email,scope:"https://www.googleapis.com/auth/wallet_object.issuer",aud:"https://oauth2.googleapis.com/token",iat,exp:iat+3600},c.key);
 const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw new Error("Google Wallet-authenticatie mislukt.");
 const data=await r.json();if(typeof data.access_token!=="string")throw new Error("Geen Google toegangstoken.");
 return data.access_token as string;
}
export async function syncWallet(cardId:string,create=false){
 const config=googleConfig();if(!config){if(create)throw new Error("Google Wallet is nog niet geconfigureerd.");return null}
 const c=await prisma.loyaltyCard.findUnique({where:{id:cardId}});
 if(!c||(!create&&!c.walletCreatedAt))return null;
 if(create&&!c.active)throw new Error("Kaart is niet actief.");
 const id=config.issuer+"."+c.id,token=await accessToken(config);
 const values={state:c.active?"ACTIVE":"INACTIVE",accountName:c.name.slice(0,20),accountId:c.cardCode,barcode:{type:"CODE_128",value:c.cardCode,alternateText:c.cardCode},loyaltyPoints:{label:"Spaarpunten",balance:{int:Math.max(0,c.points)}}};
 const headers={Authorization:"Bearer "+token,"Content-Type":"application/json"};
 const root="https://walletobjects.googleapis.com/walletobjects/v1/loyaltyObject";
 let r=await fetch(root+"/"+encodeURIComponent(id),{method:"PATCH",headers,body:JSON.stringify(values),signal:AbortSignal.timeout(8000)});
 if(r.status===404&&create){
  r=await fetch(root,{method:"POST",headers,body:JSON.stringify({id,classId:config.klass,...values}),signal:AbortSignal.timeout(8000)});
  if(r.status===409)r=await fetch(root+"/"+encodeURIComponent(id),{method:"PATCH",headers,body:JSON.stringify(values),signal:AbortSignal.timeout(8000)});
 }
 if(!r.ok)throw new Error("Google Wallet antwoordde HTTP "+r.status+".");
 const changed=await prisma.loyaltyCard.updateMany({where:{id:c.id,points:c.points,active:c.active},data:{walletCreatedAt:c.walletCreatedAt||new Date(),walletSyncPending:false}});
 if(!changed.count)await prisma.loyaltyCard.update({where:{id:c.id},data:{walletCreatedAt:c.walletCreatedAt||new Date(),walletSyncPending:true}});
 // Object ID is pre-created, so the signed link stays short and contains no personal data.
 if(create)return "https://pay.google.com/gp/v/save/"+signed({iss:config.email,aud:"google",typ:"savetowallet",iat:Math.floor(Date.now()/1000),origins:[config.origin],payload:{loyaltyObjects:[{id,classId:config.klass}]}},config.key);
 return null;
}
export async function trySyncWallet(id:string|null|undefined){if(id)try{await syncWallet(id)}catch{console.warn("[loyalty] Google Wallet synchronisatie nog niet gelukt.")}}

// Do not make payment success dependent on an external Wallet response.
export function scheduleWalletSync(id:string){if(!googleConfig())return;try{after(()=>trySyncWallet(id))}catch{console.warn("[loyalty] Background sync unavailable; card remains pending.")}}
