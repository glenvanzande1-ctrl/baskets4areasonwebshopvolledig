import {requireAdmin} from "@/lib/admin";
import {emailTestTypes} from "@/lib/email-test-types";
import {sendExampleMail} from "@/lib/email-tests";
import {createHash} from "node:crypto";
import {z} from "zod";

export const runtime="nodejs";
const schema=z.object({
 type:z.enum(emailTestTypes.map(t=>t.id)),email:z.string().trim().email().max(254),requestKey:z.string().uuid(),test:z.literal(true)
}).strict();
const reply=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request){
 const session=await requireAdmin();
 if(!session)return reply({error:"Alleen beheerders kunnen testmails versturen."},403);
 const origin=request.headers.get("origin"),configuredOrigin=process.env.APP_URL?.replace(/\/$/,"");
 if(request.headers.get("sec-fetch-site")==="cross-site"||!origin||(origin!==new URL(request.url).origin&&origin!==configuredOrigin))return reply({error:"Ongeldige herkomst."},403);
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Ongeldige aanvraag."},415);
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return reply({error:"Kies een e-mailtype, activeer de testmodus en vul één geldig e-mailadres in."},400);
 const {type,email,requestKey}=parsed.data;
 try{
  const idempotency="admin-mail-test/"+createHash("sha256").update(JSON.stringify([session.userId,type,email,requestKey])).digest("hex");
  const result=await sendExampleMail(type,email,idempotency);
  if(!result.ok)return reply({error:result.error},result.status);
  return reply(result);
 }catch{return reply({error:"Geen bevestiging van Resend. Controleer je inbox of het Resend-dashboard voordat je opnieuw probeert."},502);}
}
