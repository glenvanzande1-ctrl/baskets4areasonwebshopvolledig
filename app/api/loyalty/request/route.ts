import {NextResponse} from "next/server";
import {z} from "zod";
import {requestCard} from "@/lib/loyalty";
export async function POST(req:Request){
 const b=await req.json().catch(()=>({}));
 if(b?.website)return NextResponse.json({ok:true});
 const p=z.object({email:z.string().trim().toLowerCase().email().max(254),name:z.string().trim().min(1).max(100)}).safeParse(b);
 if(!p.success)return NextResponse.json({error:"Vul je naam en een geldig e-mailadres in."},{status:400});
 try{await requestCard(p.data.email,p.data.name);return NextResponse.json({ok:true})}
 catch{console.warn("[loyalty] aanvraag kaart mislukt");return NextResponse.json({error:"De kaart kon niet worden aangevraagd. Probeer over vijf minuten opnieuw."},{status:503})}
}
