import {NextResponse} from "next/server";
import {emailSchema} from "@/lib/newsletter-rules";
import {subscribe,NewsletterSignupError} from "@/lib/newsletter";
export async function POST(req:Request){
 let b:unknown;
 try{b=await req.json()}catch{return NextResponse.json({error:"Ongeldige aanvraag."},{status:400})}
 if(!b||typeof b!=="object")return NextResponse.json({error:"Ongeldige aanvraag."},{status:400});
 const data=b as Record<string,unknown>;
 if(data.website)return NextResponse.json({ok:true});
 const email=emailSchema.safeParse(data.email);
 if(!email.success||data.consent!==true)return NextResponse.json({error:"Vul een geldig e-mailadres in en geef toestemming."},{status:400});
 try{
  const result=await subscribe(email.data);
  return NextResponse.json({ok:true,...result});
 }catch(e){
  const code=e instanceof NewsletterSignupError?e.code:"NL-DB";
  // No email addresses, tokens, secrets or raw provider/Prisma responses in this log.
  console.warn("[newsletter/signup]",code,e instanceof NewsletterSignupError?e.detail:"Onverwachte fout");
  const error=code==="NL-WAIT"?"Probeer het over 15 minuten opnieuw.":code==="NL-MAIL"?"De kortingsmail kon niet worden gegarandeerd. Controleer je inbox en probeer later opnieuw.":"Inschrijven lukt momenteel niet. Probeer het later opnieuw.";
  return NextResponse.json({error: error+" ("+code+")"},{status:code==="NL-WAIT"?429:503});
 }
}
