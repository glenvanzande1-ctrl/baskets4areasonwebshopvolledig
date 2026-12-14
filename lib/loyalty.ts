import {randomBytes,createHash} from "node:crypto";
import {Prisma} from "@prisma/client";
import {prisma} from "@/lib/db";
import {DEFAULT_LOYALTY,earnedPoints,rewardQuote,cumulativeReturnPoints} from "@/lib/loyalty-rules";
import {escapeHtml} from "@/lib/newsletter-rules";
import {mailSettings} from "@/lib/newsletter";
type Tx=Prisma.TransactionClient;
export const secret=()=>randomBytes(32).toString("hex");
export const validSecret=(x:string)=>/^[a-f0-9]{64}$/.test(x);
export const hashSecret=(x:string)=>createHash("sha256").update(x).digest("hex");
export const validCardCode=(x:string)=>/^B4L-[A-F0-9]{16}$/.test(x);
export const normalizeCard=(x:string)=>x.trim().toUpperCase();
export async function loyaltyRules(db:Pick<Tx,"loyaltySettings">=prisma){return await db.loyaltySettings.findUnique({where:{id:"default"}})||DEFAULT_LOYALTY}
export async function requestCard(email:string,name:string){
 if(!(await loyaltyRules()).enabled)throw new Error("Spaarprogramma gepauzeerd.");
 const {key,from,base}=mailSettings(),s=secret(),now=new Date(),hash=hashSecret(s);
 const created=await prisma.$transaction(async tx=>{
  const c=await tx.loyaltyCard.findUnique({where:{email}});
  if(c?.lastRequestedAt&&now.getTime()-c.lastRequestedAt.getTime()<5*60000){if(!c.confirmationHash)throw new Error("Probeer over vijf minuten opnieuw.");return false;}
  if(await tx.loyaltyCard.count({where:{lastRequestedAt:{gte:new Date(now.getTime()-3600000)}}})>=100)throw new Error("Probeer later opnieuw.");
  const data={confirmationHash:hash,confirmationExpiresAt:new Date(now.getTime()+3600000),lastRequestedAt:now};
  await tx.loyaltyCard.upsert({where:{email},create:{...data,email,name,cardCode:"B4L-"+randomBytes(8).toString("hex").toUpperCase(),webToken:secret()},update:data});
  return true;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 if(!created)return;
 const url=base+"/klantenkaart/bevestigen?token="+s;
 const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"loyalty-"+hash},body:JSON.stringify({from,to:[email],subject:"Jouw digitale klantenkaart – Baskets4areason",html:'<p>Open je persoonlijke digitale klantenkaart via onderstaande link. Geen app nodig!</p><p><a href="'+escapeHtml(url)+'">Mijn klantenkaart openen</a></p><p>De bevestigingslink is één uur geldig. Niet aangevraagd? Negeer deze mail.</p>'}),signal:AbortSignal.timeout(15000)});
 if(!r.ok){if(r.status>=400&&r.status<500&&r.status!==408&&r.status!==409)await prisma.loyaltyCard.updateMany({where:{email,confirmationHash:hash},data:{confirmationHash:null,confirmationExpiresAt:null}});throw new Error("Bevestigingsmail niet verzonden. Probeer over vijf minuten opnieuw.");}
}
export async function confirmCard(s:string,customer?:{customerId:string;email:string}|null){
 if(!validSecret(s))return null;
 return prisma.$transaction(async tx=>{
  const c=await tx.loyaltyCard.findUnique({where:{confirmationHash:hashSecret(s)}});
  if(!c||!c.confirmationExpiresAt||c.confirmationExpiresAt<=new Date())return null;
  // A blocked, previously verified card must never be automatically reactivated.
  if(c.verifiedAt&&!c.active)return null;
  const r=await tx.loyaltyCard.updateMany({where:{id:c.id,confirmationHash:hashSecret(s)},data:{active:true,verifiedAt:c.verifiedAt||new Date(),confirmationHash:null,confirmationExpiresAt:null}});
  if(!r.count)return null;
  if(customer&&customer.email.toLowerCase()===c.email&&(!c.customerId||c.customerId===customer.customerId)){
   const existing=await tx.loyaltyCard.findUnique({where:{customerId:customer.customerId}});
   if(!existing||existing.id===c.id)await tx.loyaltyCard.update({where:{id:c.id},data:{customerId:customer.customerId}});
  }
  return c.webToken;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
// A second private mail contains the permanent card link, so customers can
// recover it from their inbox even after the one-time confirmation expires.
export async function sendPermanentCardLink(webToken:string,confirmation:string){
 try{
  const c=await prisma.loyaltyCard.findUnique({where:{webToken},select:{active:true,verifiedAt:true,email:true}});
  if(!c?.active||!c.verifiedAt)return;
  const {key,from,base}=mailSettings();
  const url=base+"/klantenkaart/"+webToken;
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"loyalty-card-"+hashSecret(confirmation)},body:JSON.stringify({from,to:[c.email],subject:"Bewaar je digitale Baskets4areason-klantenkaart",html:'<p>Je klantenkaart is klaar! Bewaar deze mail om je huidige puntensaldo op elk moment te openen.</p><p><a href="'+escapeHtml(url)+'">Mijn digitale klantenkaart</a></p><p>Je kunt de kaart aan Google Wallet toevoegen zodra deze beschikbaar is, of als snelkoppeling bewaren. Houd je persoonlijke link privé.</p>'}),signal:AbortSignal.timeout(10000)});
  if(!r.ok)console.warn("[loyalty] vaste kaartlink mail niet geaccepteerd");
 }catch{console.warn("[loyalty] vaste kaartlink mail niet verzonden")}
}
export async function linkCard(webToken:string,customer:{customerId:string;email:string}){
 const c=await prisma.loyaltyCard.findUnique({where:{webToken}});
 if(!c?.active||!c.verifiedAt||c.email!==customer.email.toLowerCase()||(c.customerId&&c.customerId!==customer.customerId))throw new Error("Gebruik hetzelfde e-mailadres als op je klantenkaart.");
 await prisma.loyaltyCard.update({where:{id:c.id},data:{customerId:customer.customerId}});
}
// Each event is immutable and unique. All callers run within the sale/order transaction.
export async function activity(tx:Tx,cardId:string,key:string,delta:number,reason:string,sourceId?:string,staffId?:string){
 if(!delta)return;
 const existing=await tx.loyaltyActivity.findUnique({where:{key}});
 if(existing)return;
 if(delta<0&&reason==="REWARD"){
  const r=await tx.loyaltyCard.updateMany({where:{id:cardId,active:true,points:{gte:-delta}},data:{points:{increment:delta},walletSyncPending:true}});
  if(!r.count)throw new Error("Het puntensaldo is gewijzigd. Controleer de klantenkaart opnieuw.");
 }else await tx.loyaltyCard.update({where:{id:cardId},data:{points:{increment:delta},walletSyncPending:true}});
 await tx.loyaltyActivity.create({data:{cardId,key,delta,reason,sourceId,staffId}});
}
export async function prepareLoyalty(tx:Tx,cardId:string,subtotal:number,redeem:boolean,expected?:number){
 const c=await tx.loyaltyCard.findUnique({where:{id:cardId}});
 const rules=await loyaltyRules(tx);
 if(!c?.active||!c.verifiedAt||!rules.enabled){if(redeem)throw new Error("Klantenkaart niet beschikbaar.");return null}
 const quote=rewardQuote(c.points,subtotal,rules,redeem);
 if(redeem&&quote.cents!==expected)throw new Error("De beloning is gewijzigd. Vernieuw het overzicht.");
 return {cardId:c.id,spend:quote.points,discount:quote.cents,earn:earnedPoints(subtotal-quote.cents,rules.pointsPerEuro),rate:rules.pointsPerEuro};
}
export async function settleOrderLoyalty(tx:Tx,order:{id:string;loyaltyCardId:string|null;loyaltyEarnPoints:number;loyaltySpendPoints:number},paid:boolean){
 if(!order.loyaltyCardId)return;
 await activity(tx,order.loyaltyCardId,order.id+(paid?":earn":":release"),paid?order.loyaltyEarnPoints:order.loyaltySpendPoints,paid?"ORDER_EARN":"ORDER_RELEASE",order.id);
}
export async function returnLoyalty(tx:Tx,sale:{id:string;loyaltyCardId:string|null;loyaltyEarnPoints:number;loyaltySpendPoints:number;total:unknown;loyaltyDiscountCents:number},returnId:string,previousGross:number,newGross:number,previousNet:number,newNet:number){
 if(!sale.loyaltyCardId)return;
 const net=Math.round(Number(sale.total)*100),gross=net+sale.loyaltyDiscountCents;
 const lost=cumulativeReturnPoints(sale.loyaltyEarnPoints,newNet,net)-cumulativeReturnPoints(sale.loyaltyEarnPoints,previousNet,net);
 const restored=cumulativeReturnPoints(sale.loyaltySpendPoints,newGross,gross)-cumulativeReturnPoints(sale.loyaltySpendPoints,previousGross,gross);
 await activity(tx,sale.loyaltyCardId,returnId+":clawback",-lost,"RETURN_EARN",sale.id);
 await activity(tx,sale.loyaltyCardId,returnId+":restore",restored,"RETURN_REWARD",sale.id);
}
