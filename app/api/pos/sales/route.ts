import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { createPosSale } from "@/lib/pos";

import { posSaleSchema as schema } from "@/lib/pos-request";
import { sumupEnabled } from "@/lib/sumup";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  let key:string|undefined;
  try {
    const body = schema.parse(await request.json());key=body.requestKey;
    if(key&&await prisma.posSumUpAttempt.findUnique({where:{id:key},select:{id:true}}))return NextResponse.json({error:"Controleer de bestaande SumUp-betaling."},{status:409});
    if(body.paymentMethod==="CARD"&&sumupEnabled())return NextResponse.json({error:"Betaal via SumUp Solo in de kassa."},{status:400});
    const sale = await createPosSale({ userId: session.userId, ...body });
    return NextResponse.json({ ok: true, saleNumber: sale.saleNumber, saleId: sale.id });
  } catch (error) {
    if(key){
      try{const existing=await prisma.posSale.findUnique({where:{requestKey:key},select:{id:true,saleNumber:true,userId:true}});if(existing&&existing.userId===session.userId)return NextResponse.json({ok:true,saleNumber:existing.saleNumber,saleId:existing.id});}
      catch{return NextResponse.json({error:"Verkoopstatus onzeker. Probeer dezelfde verkoop opnieuw."},{status:503})}
    }
    const unknown=error instanceof Prisma.PrismaClientKnownRequestError||error instanceof Prisma.PrismaClientUnknownRequestError||error instanceof Prisma.PrismaClientInitializationError;
    return NextResponse.json({error:unknown?"Databasebewerking niet bevestigd. Probeer dezelfde verkoop opnieuw.":error instanceof Error?error.message:"Verkoop opslaan mislukt."},{status:unknown?503:400});
  }
}
