import { NextResponse } from "next/server";
import { z } from "zod";
import { receiveSumupWebhook } from "@/lib/sumup-pos";
const eventSchema=z.object({event_type:z.literal("solo.transaction.updated"),payload:z.object({client_transaction_id:z.string().min(1).max(200),merchant_code:z.string().min(1).max(100),status:z.enum(["successful","failed"])})});
export async function POST(req:Request,{params}:{params:Promise<{token:string}>}){
  const {token}=await params;
  if(!/^[a-f0-9]{64}$/.test(token))return new NextResponse(null,{status:404});
  const event=eventSchema.safeParse(await req.json().catch(()=>null));
  if(!event.success)return new NextResponse(null,{status:200});
  try{await receiveSumupWebhook(token,event.data.payload);return new NextResponse(null,{status:200});}
  catch{return new NextResponse(null,{status:503});}
}
