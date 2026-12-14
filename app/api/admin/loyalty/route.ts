import {NextResponse} from "next/server";
import {z} from "zod";
import {requireManager} from "@/lib/admin";
import {prisma} from "@/lib/db";
import {activity} from "@/lib/loyalty";
import {Prisma} from "@prisma/client";
import {syncWallet,trySyncWallet} from "@/lib/google-wallet";
export async function POST(req:Request){
 const staff=await requireManager();if(!staff)return NextResponse.json({error:"Geen toegang."},{status:403});
 try{
 const b=await req.json();
 if(b.action==="settings"){
  const data=z.object({enabled:z.boolean(),pointsPerEuro:z.number().int().min(1).max(100),rewardPoints:z.number().int().min(1).max(100000),rewardCents:z.number().int().min(1).max(100000)}).parse(b);
  await prisma.loyaltySettings.upsert({where:{id:"default"},create:data,update:data});
 }else if(b.action==="adjust"){
  const p=z.object({id:z.string(),delta:z.number().int().min(-100000).max(100000).refine(v=>v!==0),note:z.string().trim().min(5).max(250),key:z.string().uuid()}).parse(b);
  await prisma.$transaction(async tx=>{const c=await tx.loyaltyCard.findUniqueOrThrow({where:{id:p.id}});if(!c.verifiedAt)throw new Error("Onbevestigde kaart.");await activity(tx,c.id,"admin:"+p.key,p.delta,"MANUAL",p.note,staff.userId)},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  await trySyncWallet(p.id);
 }else if(b.action==="active"){
  const p=z.object({id:z.string(),active:z.boolean()}).parse(b);
  const c=await prisma.loyaltyCard.findUniqueOrThrow({where:{id:p.id}});if(!c.verifiedAt)throw new Error("Kaart moet eerst bevestigd worden.");
  await prisma.loyaltyCard.update({where:{id:p.id},data:{active:p.active,walletSyncPending:true,confirmationHash:null,confirmationExpiresAt:null}});
  await trySyncWallet(p.id);
 }else if(b.action==="sync"){await syncWallet(z.string().parse(b.id));}
 else return NextResponse.json({error:"Onbekende actie."},{status:400});
 return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Actie mislukt. Controleer de invoer en instellingen."},{status:400})}
}
