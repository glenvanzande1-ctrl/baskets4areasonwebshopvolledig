import {createHash} from "node:crypto";
import {isTestMode} from "./environment";
export type FooterPayment={id:string;label:string;image:string|null};
const METHODS="https://api.mollie.com/v2/methods?locale=nl_BE&sequenceType=oneoff&includeWallets=applepay,googlepay";
const TTL=10*60*1000;
let cached:{fingerprint:string;until:number;methods:FooterPayment[]}|undefined;
let inflight:{fingerprint:string;promise:Promise<FooterPayment[]>}|undefined;
function keyOf(raw:string|undefined){
 const key=(raw||"").trim().replace(/^(["'])(.*)\1$/,"$2").trim().replace(/^Bearer\s+/i,"").trim();
 return /^live_[A-Za-z0-9]+$/.test(key)?key:null;
}
export function trustedPaymentImage(value:unknown){
 if(typeof value!=="string")return null;
 try{
  const u=new URL(value);
  // Only provider-supplied PNG images at the documented Mollie icon path.
  if(u.protocol!=="https:"||!["mollie.com","www.mollie.com"].includes(u.hostname)||u.port||u.username||u.password||u.search||u.hash||!/^\/external\/icons\/payment-methods\/[A-Za-z0-9_@.%+-]+\.png$/.test(u.pathname))return null;
  u.hostname="www.mollie.com";
  return u.href;
 }catch{return null;}
}
async function loadIcon(url:string|null):Promise<string|null>{
 if(!url)return null;
 try{
  const r=await fetch(url,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(2500)});
  if(!r.ok||!r.headers.get("content-type")?.startsWith("image/png"))return null;
  if(Number(r.headers.get("content-length"))>65536)return null;
  const bytes=Buffer.from(await r.arrayBuffer());
  if(bytes.length>65536||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return null;
  // Inline the official icon: no visitor-side request to a third party.
  return "data:image/png;base64,"+bytes.toString("base64");
 }catch{return null;}
}
async function fetchMethods(key:string):Promise<FooterPayment[]>{
 const r=await fetch(METHODS,{headers:{Authorization:"Bearer "+key,Accept:"application/json"},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(2500)});
 if(!r.ok)throw new Error("Betalingsmethoden tijdelijk niet beschikbaar.");
 const data=await r.json();
 if(!Array.isArray(data?._embedded?.methods))throw new Error("Ongeldige Mollie-response.");
 const seen=new Set<string>();
 const methods=data._embedded.methods.filter((m:any)=>{
  if(!m||typeof m.id!=="string"||!/^[-a-z0-9]{1,40}$/.test(m.id)||m.status!=="activated"||m.id==="pointofsale"||seen.has(m.id)||typeof m.description!=="string"||!m.description.trim())return false;
  seen.add(m.id);return true;
 }).slice(0,24);
 return Promise.all(methods.map(async(m:any)=>({id:m.id,label:m.description.trim().slice(0,100),image:await loadIcon(trustedPaymentImage(m.image?.size2x)||trustedPaymentImage(m.image?.size1x))})));
}
export async function getFooterPayments():Promise<FooterPayment[]>{
 try{
  if(isTestMode())return [];
  const key=keyOf(process.env.MOLLIE_API_KEY);
  if(!key)return [];
  const fingerprint=createHash("sha256").update(key).digest("hex");
  if(cached?.fingerprint===fingerprint&&cached.until>Date.now())return cached.methods;
  if(inflight?.fingerprint===fingerprint)return inflight.promise;
  const promise=fetchMethods(key).then(methods=>{
   cached={fingerprint,until:Date.now()+TTL,methods};return methods;
  }).catch(()=>[]).finally(()=>{if(inflight?.promise===promise)inflight=undefined;});
  inflight={fingerprint,promise};return promise;
 }catch{return [];}
}
