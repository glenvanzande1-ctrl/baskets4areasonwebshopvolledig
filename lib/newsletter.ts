import {randomBytes,randomUUID,createHash} from "node:crypto";
import {prisma} from "@/lib/db";
import {Prisma} from "@prisma/client";
import {campaignSchema,newsletterHtml,escapeHtml, type CampaignContent} from "@/lib/newsletter-rules";
export const token=()=>randomBytes(32).toString("hex");
export const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
export const validToken=(s:unknown):s is string=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
export type SignupErrorCode="NL-CONFIG"|"NL-DB"|"NL-MAIL"|"NL-WAIT";
export class NewsletterSignupError extends Error {
 constructor(public readonly code:SignupErrorCode,public readonly detail:string){super(detail);this.name="NewsletterSignupError"}
}
export function mailSettings(){
 const key=process.env.RESEND_API_KEY?.trim(), from=(process.env.NEWSLETTER_FROM||process.env.EMAIL_FROM)?.trim(), raw=(process.env.APP_URL||process.env.NEXT_PUBLIC_APP_URL)?.trim();
 if(!key||!from||!raw)throw new NewsletterSignupError("NL-CONFIG","Ontbrekende nieuwsbriefconfiguratie: "+[!key&&"RESEND_API_KEY",!from&&"EMAIL_FROM",!raw&&"APP_URL"].filter(Boolean).join(", "));
 let url:URL;
 try{url=new URL(raw)}catch{throw new NewsletterSignupError("NL-CONFIG","APP_URL is geen geldige URL.")}
 if(url.username||url.password||url.search||url.hash||(url.protocol!=="https:"&&!(process.env.NODE_ENV!=="production"&&url.protocol==="http:")))throw new NewsletterSignupError("NL-CONFIG","APP_URL moet een geldige HTTPS-webshop-URL zijn.");
 return {key,from,base:url.origin};
}
async function provider(path:string,body:unknown,id:string){
 const {key}=mailSettings();
 return fetch("https://api.resend.com/"+path,{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":id},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
}
export async function subscribe(email:string){
 const {from,base}=mailSettings();const secret=token(),now=new Date(),digest=hash(secret);
 let created=false;
 for(let attempt=0;attempt<3;attempt++){
  try{
   created=await prisma.$transaction(async tx=>{
    const old=await tx.newsletterSubscriber.findUnique({where:{email}});
    if(old?.status==="ACTIVE")return false;
    if(old?.confirmationRequestedAt&&now.getTime()-old.confirmationRequestedAt.getTime()<900000){
     if(!old.confirmTokenHash)throw new NewsletterSignupError("NL-WAIT","Vorige bevestigingsmail is mislukt; wacht maximaal 15 minuten voor een nieuwe poging.");
     return false;
    }
    const recent=await tx.newsletterSubscriber.count({where:{confirmationRequestedAt:{gte:new Date(now.getTime()-3600000)}}});
    if(recent>=100)throw new NewsletterSignupError("NL-WAIT","Tijdelijke inschrijflimiet bereikt.");
    const data={confirmTokenHash:digest,confirmExpiresAt:new Date(now.getTime()+48*3600000),confirmationRequestedAt:now};
    await tx.newsletterSubscriber.upsert({where:{email},create:{email,unsubscribeToken:token(),...data},update:data});
    return true;
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
   break;
  }catch(e){
   if(e instanceof NewsletterSignupError)throw e;
   const code=e instanceof Prisma.PrismaClientKnownRequestError?e.code:"onbekend";
   if((code==="P2034"||code==="P2002")&&attempt<2)continue;
   throw new NewsletterSignupError("NL-DB","Databasebewerking mislukt: "+code);
  }
 }
 if(!created)return;
 const url=base+"/nieuwsbrief/bevestigen?token="+secret;
 let response:Response;
 try{
  response=await provider("emails",{from,to:[email],subject:"Bevestig je inschrijving bij Baskets4areason",html:'<p>Je vroeg aan om onze nieuwsbrief te ontvangen.</p><p><a href="'+escapeHtml(url)+'">Bevestig mijn inschrijving</a></p><p>Deze link is 48 uur geldig. Niet aangevraagd? Negeer deze mail.</p>'},"newsletter-confirm-"+digest);
 }catch{
  // Network timeout may mean the email WAS sent. Preserve its valid token.
  throw new NewsletterSignupError("NL-MAIL","Geen antwoord van de mailprovider; controleer de verzendstatus.");
 }
 if(!response.ok){
  // Clear a rejected confirmation token, but retain the last attempt timestamp
  // so abuse limits stay effective and the next retry doesn't report success.
  if(response.status>=400&&response.status<500&&response.status!==408&&response.status!==409){
   try{await prisma.newsletterSubscriber.updateMany({where:{email,confirmTokenHash:digest},data:{confirmTokenHash:null,confirmExpiresAt:null}})}
   catch{throw new NewsletterSignupError("NL-DB","Bijwerken van mislukte bevestiging mislukt.")}
  }
  throw new NewsletterSignupError("NL-MAIL","Mailprovider antwoordde HTTP "+response.status+".");
 }
}
export async function confirm(secret:string){
 if(!validToken(secret))return false;
 const res=await prisma.newsletterSubscriber.updateMany({where:{confirmTokenHash:hash(secret),confirmExpiresAt:{gt:new Date()},status:{not:"ACTIVE"}},data:{status:"ACTIVE",consentSource:"WEBSITE",consentNote:"Dubbele opt-in via bevestigingsmail",consentedAt:new Date(),unsubscribedAt:null,confirmTokenHash:null,confirmExpiresAt:null,unsubscribeToken:token()}});
 return res.count===1;
}
export async function unsubscribe(where:{unsubscribeToken:string}|{id:string}){
 await prisma.newsletterSubscriber.updateMany({where,data:{status:"UNSUBSCRIBED",unsubscribedAt:new Date(),confirmTokenHash:null,confirmExpiresAt:null}});
}
export async function importSubscribers(rows:{email:string;name:string|null}[],source:string,note:string,staffId:string){
 const data=rows.map(r=>({...r,status:"ACTIVE" as const,consentSource:source,consentNote:note+" (medewerker "+staffId+")",consentedAt:new Date(),unsubscribeToken:token()}));
 const inserted=await prisma.newsletterSubscriber.createMany({data,skipDuplicates:true});
 return {added:inserted.count,existing:rows.length-inserted.count};
}
function content(c:{subject:string;title:string;body:string;imageUrl:string|null;actionLabel:string|null;actionUrl:string|null}):CampaignContent{
 return campaignSchema.parse({...c,imageUrl:c.imageUrl||"",actionLabel:c.actionLabel||"",actionUrl:c.actionUrl||""});
}
export async function sendTest(c:CampaignContent,email:string){
 const {from}=mailSettings();
 const r=await provider("emails",{from,to:[email],subject:"[TEST] "+c.subject,html:newsletterHtml(c,null)},"newsletter-test-"+randomUUID());
 if(!r.ok)throw new Error("Resend weigerde de testmail (HTTP "+r.status+").");
}
export async function startCampaign(id:string,expected:number){
 mailSettings();
 await prisma.$transaction(async tx=>{
  const active=await tx.newsletterSubscriber.findMany({where:{status:"ACTIVE"},select:{id:true},take:5001});
  if(active.length!==expected||!active.length||active.length>5000)throw new Error("Aantal actieve abonnees gewijzigd, leeg of groter dan 5.000. Vernieuw het overzicht.");
  const updated=await tx.newsletterCampaign.updateMany({where:{id,status:"DRAFT"},data:{status:"SENDING",startedAt:new Date()}});
  if(!updated.count)throw new Error("Deze nieuwsbrief is niet langer een concept.");
  await tx.newsletterDelivery.createMany({data:active.map(s=>({campaignId:id,subscriberId:s.id}))});
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
export async function sendNext(id:string){
 const {from,base}=mailSettings();const lease=randomUUID(),now=new Date();
 const acquired=await prisma.newsletterCampaign.updateMany({where:{id,status:"SENDING",OR:[{leaseUntil:null},{leaseUntil:{lt:now}}]},data:{leaseId:lease,leaseUntil:new Date(now.getTime()+90000)}});
 if(!acquired.count)return {done:false,paused:true,message:"Geen actieve verzending of een andere verzendsessie is bezig."};
 const where={campaignId:id};
 try{
  const c=await prisma.newsletterCampaign.findUniqueOrThrow({where:{id}});
  await prisma.newsletterDelivery.updateMany({where:{...where,status:"SENDING"},data:{status:"UNCERTAIN",failureReason:"Vorige verzendsessie onderbroken; niet automatisch opnieuw verstuurd."}});
  await prisma.newsletterDelivery.updateMany({where:{...where,status:"PENDING",subscriber:{status:{not:"ACTIVE"}}},data:{status:"SKIPPED"}});
  const rows=await prisma.newsletterDelivery.findMany({where:{...where,status:"PENDING",subscriber:{status:"ACTIVE"}},include:{subscriber:true},orderBy:{id:"asc"},take:25});
  if(rows.length){
   const batch=randomUUID(),ids=rows.map(r=>r.id);
   await prisma.newsletterDelivery.updateMany({where:{id:{in:ids},status:"PENDING"},data:{status:"SENDING",batchId:batch,attemptedAt:new Date()}});
   const eligible=await prisma.newsletterDelivery.findMany({where:{id:{in:ids},status:"SENDING",subscriber:{status:"ACTIVE"}},include:{subscriber:true},orderBy:{id:"asc"}});
   await prisma.newsletterDelivery.updateMany({where:{id:{in:ids},status:"SENDING",subscriber:{status:{not:"ACTIVE"}}},data:{status:"SKIPPED"}});
   if(eligible.length){
    const messages=eligible.map(({subscriber:s})=>({from,to:[s.email],subject:c.subject,html:newsletterHtml(content(c),base+"/nieuwsbrief/uitschrijven?token="+s.unsubscribeToken),headers:{"List-Unsubscribe":"<"+base+"/api/newsletter/unsubscribe?token="+s.unsubscribeToken+">","List-Unsubscribe-Post":"List-Unsubscribe=One-Click"}}));
    let r:Response|undefined;
    try{r=await provider("emails/batch",messages,"newsletter-"+batch)}catch{}
    const idsSent=eligible.map(r=>r.id);
    if(r?.ok){
     const result=await r.json().catch(()=>null);
     if(Array.isArray(result?.data)&&result.data.length===eligible.length&&result.data.every((x:{id?:string})=>typeof x.id==="string")){
      await prisma.$transaction(eligible.map((d,i)=>prisma.newsletterDelivery.update({where:{id:d.id},data:{status:"ACCEPTED",providerEmailId:result.data[i].id}})));
     }else await prisma.newsletterDelivery.updateMany({where:{id:{in:idsSent}},data:{status:"UNCERTAIN",failureReason:"Onvolledig providerantwoord"}});
    }else{
     const rejected=!!r&&r.status>=400&&r.status<500&&r.status!==408&&r.status!==409;
     await prisma.newsletterDelivery.updateMany({where:{id:{in:idsSent}},data:{status:rejected?"PENDING":"UNCERTAIN",failureReason:r?"Resend HTTP "+r.status:"Netwerkfout: mogelijk geaccepteerd"}});
     return {done:false,paused:true,message:rejected?"Resend weigerde de batch. Controleer configuratie of limieten; hervat daarna.":"Verzendstatus onzeker. Deze batch wordt niet automatisch herhaald; controleer Resend."};
    }
   }
  }
  const remaining=await prisma.newsletterDelivery.count({where:{...where,status:"PENDING"}});
  if(!remaining)await prisma.newsletterCampaign.updateMany({where:{id,leaseId:lease},data:{status:"COMPLETED",finishedAt:new Date()}});
  return {done:!remaining,paused:false,message:""};
 }finally{await prisma.newsletterCampaign.updateMany({where:{id,leaseId:lease},data:{leaseId:null,leaseUntil:null}});}
}
