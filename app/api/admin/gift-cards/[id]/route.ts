import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {Prisma} from "@prisma/client";
import {sendGiftCardEmail} from "@/lib/email";
import {getMolliePayment} from "@/lib/mollie";
import {applyGiftPayment} from "@/lib/gift-payment";
import {z} from "zod";
export async function PATCH(req:Request,{params}:{params:Promise<{id:string}>}){
 const session=await getSession();if(!session||session.role==="CASHIER")return NextResponse.json({error:"Geen toegang."},{status:403});
 const {id}=await params;
 const p=z.object({action:z.enum(["resend","block","unblock","refresh"])}).safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:"Ongeldige actie."},{status:400});
 try{
  const c=await prisma.giftCard.findUniqueOrThrow({where:{id}});
  if(p.data.action==="resend"){
   if(c.status!=="ACTIVE"||!c.expiresAt||c.expiresAt<=new Date())throw new Error("Alleen actieve cadeaubonnen kunnen opnieuw worden verstuurd.");
   if(!await sendGiftCardEmail(id,true))throw new Error("E-mail kon niet worden verstuurd. Controleer Resend.");
   await prisma.auditLog.create({data:{userId:session.userId,action:"GIFT_CARD_EMAIL_RESENT",entityType:"GiftCard",entityId:id}});
  }else if(p.data.action==="refresh"){
   if(c.source!=="ONLINE"||!c.providerPaymentId)throw new Error("Geen Mollie-betaling gekoppeld.");
   await applyGiftPayment(await getMolliePayment(c.providerPaymentId));
  }else{
   if(session.role!=="ADMIN")return NextResponse.json({error:"Alleen administrators kunnen cadeaubonnen blokkeren."},{status:403});
   const block=p.data.action==="block";
   await prisma.$transaction(async tx=>{
    const current=await tx.giftCard.findUniqueOrThrow({where:{id}});
    if(!current.paidAt||!current.expiresAt||current.expiresAt<=new Date()||current.reservedCents>0||(block?current.status!=="ACTIVE":current.status!=="BLOCKED"))throw new Error("Deze cadeaubon kan nu niet gewijzigd worden (controleer status en reserveringen).");
    await tx.giftCard.update({where:{id},data:{status:block?"BLOCKED":"ACTIVE"}});
    await tx.auditLog.create({data:{userId:session.userId,action:block?"GIFT_CARD_BLOCKED":"GIFT_CARD_UNBLOCKED",entityType:"GiftCard",entityId:id}});
   },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  }
  return NextResponse.json({ok:true});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Actie niet uitgevoerd."},{status:400});}
}
