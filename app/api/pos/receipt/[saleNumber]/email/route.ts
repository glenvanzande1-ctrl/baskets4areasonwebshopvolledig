import { NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "node:crypto";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { renderReceiptPdf } from "@/lib/receipt-pdf";

export const runtime="nodejs";
const schema=z.object({email:z.string().trim().email().max(254),requestKey:z.string().uuid()}).strict();
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(request:Request,{params}:{params:Promise<{saleNumber:string}>}){
  const session=await getSession();
  if(!session)return reply({error:"Niet ingelogd. Meld je opnieuw aan."},401);
  // Only JSON from the existing staff interface. Cookies are SameSite=Lax.
  const origin=request.headers.get("origin");
  const configuredOrigin=process.env.APP_URL?.replace(/\/$/,"");
  if(request.headers.get("sec-fetch-site")==="cross-site"||
    (origin&&origin!==new URL(request.url).origin&&origin!==configuredOrigin))return reply({error:"Ongeldige herkomst."},403);
  if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Ongeldige aanvraag."},415);
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if(!parsed.success)return reply({error:"Vul een geldig e-mailadres in."},400);
  const key=process.env.RESEND_API_KEY?.trim(),from=process.env.EMAIL_FROM?.trim();
  if(!key||!from)return reply({error:"E-mail is nog niet geconfigureerd. Druk het ticket af of contacteer de beheerder."},503);
  const {saleNumber}=await params;
  if(saleNumber.length>100)return reply({error:"Kassaticket niet gevonden."},404);
  try{
    const sale=await prisma.posSale.findUnique({where:{saleNumber},include:{items:{orderBy:[{createdAt:"asc"},{id:"asc"}]},user:{select:{firstName:true}}}});
    if(!sale)return reply({error:"Kassaticket niet gevonden."},404);
    if(sale.status==="VOIDED")return reply({error:"Deze verkoop is geannuleerd. Het ticket kan niet worden verstuurd."},409);
    const pdf=renderReceiptPdf(sale);
    const filename="Kassaticket-"+sale.saleNumber.replace(/[^A-Za-z0-9_-]/g,"-")+".pdf";
    const idempotency="pos-receipt/"+createHash("sha256").update(JSON.stringify([sale.id,parsed.data.email,parsed.data.requestKey])).digest("hex");
    const result=await fetch("https://api.resend.com/emails",{
      method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":idempotency},
      signal:AbortSignal.timeout(15000),body:JSON.stringify({
        from,to:[parsed.data.email],subject:"Jouw kassaticket – Baskets4areason",
        text:"Bedankt voor je aankoop bij Baskets4areason! Je kassaticket vind je als PDF in de bijlage.",
        html:"<p>Bedankt voor je aankoop bij <strong>Baskets4areason</strong>!</p><p>Je kassaticket vind je als PDF in de bijlage.</p><p>Graag tot binnenkort!</p><p>Baskets4areason · Zele</p>",
        attachments:[{filename,content:pdf.toString("base64")}],
      })
    });
    const data=await result.json().catch(()=>null);
    if(!result.ok||typeof data?.id!=="string"){
      console.error("POS receipt email rejected",result.status);
      return reply({error:"Verzending niet bevestigd. Controleer het adres of probeer opnieuw."},502);
    }
    return reply({ok:true});
  }catch{
    return reply({error:"Verzending niet bevestigd. Probeer opnieuw of druk het ticket af."},502);
  }
}
