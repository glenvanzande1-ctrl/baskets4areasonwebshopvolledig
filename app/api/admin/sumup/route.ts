import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { pairSumupReader } from "@/lib/sumup";
const schema=z.object({pairingCode:z.string().trim().regex(/^[A-Za-z0-9]{8,9}$/),name:z.string().trim().min(1).max(100)});
export async function POST(req:Request) {
  if(!await requireAdmin())return NextResponse.json({error:"Geen toegang."},{status:403});
  const data=schema.safeParse(await req.json().catch(()=>null));
  if(!data.success)return NextResponse.json({error:"Controleer de koppelcode en naam."},{status:400});
  try{return NextResponse.json(await pairSumupReader(data.data.pairingCode,data.data.name));}
  catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Koppelen mislukt."},{status:400});}
}
