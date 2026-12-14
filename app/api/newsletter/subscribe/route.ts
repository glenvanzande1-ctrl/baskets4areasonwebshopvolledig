import {NextResponse} from "next/server";
import {emailSchema} from "@/lib/newsletter-rules";
import {subscribe} from "@/lib/newsletter";
export async function POST(req:Request){
 try{
  const b=await req.json();if(b.website)return NextResponse.json({ok:true});
  const email=emailSchema.safeParse(b.email);
  if(!email.success||b.consent!==true)return NextResponse.json({error:"Vul een geldig e-mailadres in en geef toestemming."},{status:400});
  await subscribe(email.data);return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Inschrijven lukt momenteel niet. Probeer het later opnieuw."},{status:503})}
}
