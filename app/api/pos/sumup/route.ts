import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { posSaleSchema } from "@/lib/pos-request";
import { sumupEnabled } from "@/lib/sumup";
import { activeSumupAttempt,prepareSumupAttempt,refreshSumupAttempt,publicSumupAttempt } from "@/lib/sumup-pos";

const schema=posSaleSchema.extend({requestKey:z.string().uuid(),paymentMethod:z.literal("CARD"),expectedDueCents:z.number().int().positive().max(9999999999)});

export async function POST(req:Request){
  const session=await getSession();
  if(!session)return NextResponse.json({error:"Niet ingelogd."},{status:401});
  if(!sumupEnabled())return NextResponse.json({error:"SumUp is niet ingeschakeld."},{status:400});
  const parsed=schema.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return NextResponse.json({error:"Ongeldige betaalgegevens."},{status:400});
  try{
    const a=await prepareSumupAttempt({...parsed.data,userId:session.userId});
    return NextResponse.json(publicSumupAttempt(a,true));
  }catch(e){
    try {
      const existing=await prisma.posSumUpAttempt.findUnique({where:{id:parsed.data.requestKey}});
      if(existing&&existing.userId===session.userId)return NextResponse.json(publicSumupAttempt(existing,true));
      if(!existing&&e instanceof Error&&!e.name.startsWith("Prisma"))return NextResponse.json({error:e.message},{status:400});
    }catch{}
    return NextResponse.json({error:"Betaling niet bevestigd. Controleer dezelfde verkoop.",retry:true},{status:409});
  }
}
export async function GET(req:Request){
  const session=await getSession();
  if(!session)return NextResponse.json({error:"Niet ingelogd."},{status:401});
  if(!sumupEnabled())return NextResponse.json({attempt:null});
  const id=new URL(req.url).searchParams.get("id");
  try{
    const a=id?await prisma.posSumUpAttempt.findUnique({where:{id}}):await activeSumupAttempt();
    if(!a)return NextResponse.json({attempt:null});
    const fresh=await refreshSumupAttempt(a.id);
    return NextResponse.json({attempt:publicSumupAttempt(fresh,a.userId===session.userId||session.role!=="CASHIER")});
  }catch{return NextResponse.json({error:"Betaalstatus niet beschikbaar. Controleer opnieuw; start geen tweede kaartbetaling."},{status:503});}
}
